using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

internal static class WindowsLoopback
{
    private const int FingerprintRate = 8000;
    private const int Render = 0;
    private const int Multimedia = 1;
    private const uint Loopback = 0x00020000;
    private const uint Silent = 0x2;
    private const uint TimestampError = 0x4;

    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length == 1 && args[0] == "--self-test")
        {
            SelfTest();
            return 0;
        }

        int seconds, previewSeconds;
        if (args.Length != 3 || args[0] != "--capture" ||
            !int.TryParse(args[1], out seconds) || seconds < 2 || seconds > 15 ||
            !int.TryParse(args[2], out previewSeconds) || previewSeconds < 2 || previewSeconds >= seconds)
        {
            return 2;
        }

        try
        {
            using (Stream output = Console.OpenStandardOutput())
                Capture(seconds, previewSeconds, output);
            return 0;
        }
        catch (COMException error)
        {
            Console.Error.WriteLine("WASAPI " + error.ErrorCode.ToString("X8"));
            return 3;
        }
        catch (NotSupportedException)
        {
            Console.Error.WriteLine("Unsupported playback format");
            return 4;
        }
    }

    private static void Capture(int seconds, int previewSeconds, Stream output)
    {
        IDeviceEnumerator enumerator = (IDeviceEnumerator)new DeviceEnumerator();
        IDevice device = null;
        IAudioClient client = null;
        ICaptureClient capture = null;
        IntPtr formatPointer = IntPtr.Zero;
        bool started = false;
        try
        {
            Check(enumerator.GetDefaultAudioEndpoint(Render, Multimedia, out device));
            Guid audioClientId = typeof(IAudioClient).GUID;
            object audioClient;
            Check(device.Activate(ref audioClientId, 23, IntPtr.Zero, out audioClient));
            client = (IAudioClient)audioClient;
            Check(client.GetMixFormat(out formatPointer));
            var format = new MixFormat(formatPointer);
            Check(client.Initialize(0, Loopback, 2000000, 0, formatPointer, IntPtr.Zero));
            Guid captureId = typeof(ICaptureClient).GUID;
            object captureClient;
            Check(client.GetService(ref captureId, out captureClient));
            capture = (ICaptureClient)captureClient;

            var samples = new float[format.Rate * seconds];
            Check(client.Start());
            started = true;
            var clock = Stopwatch.StartNew();
            double startedAt = Stopwatch.GetTimestamp() * (10000000.0 / Stopwatch.Frequency);
            Console.Error.WriteLine("RECORDING");

            int written = 0;
            int sentSeconds = 0;
            ulong? nextDeviceFrame = null;
            byte[] packet = new byte[0];
            while (clock.Elapsed.TotalSeconds < seconds && written < samples.Length)
            {
                if (sentSeconds == 0 && (written >= previewSeconds * format.Rate ||
                    clock.Elapsed.TotalSeconds >= previewSeconds + 0.12))
                {
                    WritePcm(output, samples, format.Rate, 0, previewSeconds);
                    sentSeconds = previewSeconds;
                }
                uint ready;
                Check(capture.GetNextPacketSize(out ready));
                if (ready == 0)
                {
                    Thread.Sleep(8);
                    continue;
                }

                IntPtr buffer;
                uint frames, flags;
                ulong deviceFrame, timestamp;
                Check(capture.GetBuffer(out buffer, out frames, out flags, out deviceFrame, out timestamp));
                try
                {
                    int count = (int)frames;
                    if (!nextDeviceFrame.HasValue)
                    {
                        double offset = timestamp != 0 && (flags & TimestampError) == 0
                            ? (timestamp - startedAt) * format.Rate / 10000000.0
                            : clock.Elapsed.TotalSeconds * format.Rate - count;
                        written = (int)Math.Max(0, Math.Min(samples.Length, offset));
                    }
                    else if (deviceFrame > nextDeviceFrame.Value)
                    {
                        int gap = (int)Math.Min((ulong)(samples.Length - written), deviceFrame - nextDeviceFrame.Value);
                        written += gap;
                    }

                    int length = Math.Min(count, samples.Length - written);
                    if (length > 0 && (flags & Silent) == 0)
                    {
                        int bytes = length * format.Stride;
                        if (packet.Length < bytes) packet = new byte[bytes];
                        Marshal.Copy(buffer, packet, 0, bytes);
                        format.ReadMono(packet, length, samples, written);
                    }
                    written += length;
                    nextDeviceFrame = deviceFrame + frames;
                }
                finally
                {
                    Check(capture.ReleaseBuffer(frames));
                }
            }
            Check(client.Stop());
            started = false;
            WritePcm(output, samples, format.Rate, sentSeconds, seconds);
        }
        finally
        {
            if (started) client.Stop();
            if (formatPointer != IntPtr.Zero) Marshal.FreeCoTaskMem(formatPointer);
            if (capture != null) Marshal.ReleaseComObject(capture);
            if (client != null) Marshal.ReleaseComObject(client);
            if (device != null) Marshal.ReleaseComObject(device);
            Marshal.ReleaseComObject(enumerator);
        }
    }

    private static void WritePcm(Stream output, float[] samples, int rate, int startSeconds, int endSeconds)
    {
        byte[] pcm = EncodePcm(samples, rate, startSeconds, endSeconds);
        output.Write(pcm, 0, pcm.Length);
        output.Flush();
    }

    private static byte[] EncodePcm(float[] samples, int rate, int startSeconds, int endSeconds)
    {
        var output = new byte[(endSeconds - startSeconds) * FingerprintRate * 2];
        double ratio = (double)rate / FingerprintRate;
        for (int i = 0; i < output.Length / 2; i++)
        {
            // Average input samples over each output interval, including fractional sample boundaries.
            int outputIndex = i + startSeconds * FingerprintRate;
            double start = outputIndex * ratio;
            double end = Math.Min(samples.Length, (outputIndex + 1) * ratio);
            double sum = 0;
            for (int frame = (int)start; frame < end; frame++)
            {
                double weight = Math.Min(end, frame + 1) - Math.Max(start, frame);
                sum += samples[frame] * weight;
            }
            int value = (int)Math.Round(Math.Max(-1, Math.Min(1, sum / ratio)) * 32767);
            output[i * 2] = (byte)value;
            output[i * 2 + 1] = (byte)(value >> 8);
        }
        return output;
    }

    private static void SelfTest()
    {
        // This exercises conversion solely with generated samples.
        foreach (int rate in new int[] { 44100, 48000, 96000 })
        {
            var samples = new float[rate];
            for (int i = 0; i < samples.Length; i++) samples[i] = (float)(0.4 * Math.Sin(2 * Math.PI * 440 * i / rate));
            byte[] pcm = EncodePcm(samples, rate, 0, 1);
            if (pcm.Length != FingerprintRate * 2) throw new InvalidDataException("Wrong PCM length");
            double energy = 0;
            for (int i = 0; i < pcm.Length; i += 2) energy += Math.Pow(BitConverter.ToInt16(pcm, i) / 32768.0, 2);
            double rms = Math.Sqrt(energy / FingerprintRate);
            if (rms < 0.27 || rms > 0.29) throw new InvalidDataException("Wrong PCM energy");
        }
        var silence = new float[15 * 44100];
        using (var streamed = new MemoryStream())
        {
            WritePcm(streamed, silence, 44100, 0, 6);
            if (streamed.Length != 6 * FingerprintRate * 2) throw new InvalidDataException("Wrong preview length");
            WritePcm(streamed, silence, 44100, 6, 15);
            if (streamed.Length != 15 * FingerprintRate * 2) throw new InvalidDataException("Wrong final length");
        }
        Console.WriteLine("PASS Windows loopback helper PCM conversion with generated audio.");
    }

    private static void Check(int result)
    {
        if (result < 0) Marshal.ThrowExceptionForHR(result);
    }

    private sealed class MixFormat
    {
        public readonly int Rate;
        public readonly int Stride;
        private readonly int channels;
        private readonly int sampleBytes;
        private readonly bool floatingPoint;

        public MixFormat(IntPtr format)
        {
            int tag = (ushort)Marshal.ReadInt16(format);
            if (tag == 0xfffe && Marshal.ReadInt16(format, 16) >= 22)
            {
                Guid subtype = (Guid)Marshal.PtrToStructure(IntPtr.Add(format, 24), typeof(Guid));
                if (subtype == new Guid("00000001-0000-0010-8000-00aa00389b71")) tag = 1;
                if (subtype == new Guid("00000003-0000-0010-8000-00aa00389b71")) tag = 3;
            }
            Rate = Marshal.ReadInt32(format, 4);
            Stride = (ushort)Marshal.ReadInt16(format, 12);
            channels = (ushort)Marshal.ReadInt16(format, 2);
            sampleBytes = (ushort)Marshal.ReadInt16(format, 14) / 8;
            floatingPoint = tag == 3;
            if (Rate < FingerprintRate || Rate > 384000 || channels < 1 || channels > 32 ||
                Stride != channels * sampleBytes ||
                (floatingPoint ? sampleBytes != 4 && sampleBytes != 8 : tag != 1 || sampleBytes < 1 || sampleBytes > 4))
                throw new NotSupportedException();
        }

        public void ReadMono(byte[] packet, int frames, float[] samples, int start)
        {
            for (int frame = 0; frame < frames; frame++)
            {
                double sum = 0;
                for (int channel = 0; channel < channels; channel++)
                    sum += ReadSample(packet, frame * Stride + channel * sampleBytes);
                double value = sum / channels;
                samples[start + frame] = double.IsNaN(value) ? 0 : (float)Math.Max(-1, Math.Min(1, value));
            }
        }

        private double ReadSample(byte[] packet, int offset)
        {
            if (floatingPoint)
                return sampleBytes == 4 ? BitConverter.ToSingle(packet, offset) : BitConverter.ToDouble(packet, offset);
            switch (sampleBytes)
            {
                case 1: return (packet[offset] - 128) / 128.0;
                case 2: return BitConverter.ToInt16(packet, offset) / 32768.0;
                case 3:
                    int value = packet[offset] | packet[offset + 1] << 8 | (sbyte)packet[offset + 2] << 16;
                    return value / 8388608.0;
                default: return BitConverter.ToInt32(packet, offset) / 2147483648.0;
            }
        }
    }

    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
    private class DeviceEnumerator { }

    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IDeviceEnumerator
    {
        [PreserveSig] int EnumAudioEndpoints(int flow, uint state, IntPtr devices);
        [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IDevice device);
    }

    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IDevice
    {
        [PreserveSig] int Activate(ref Guid type, uint context, IntPtr parameters, [MarshalAs(UnmanagedType.IUnknown)] out object instance);
    }

    [ComImport, Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioClient
    {
        [PreserveSig] int Initialize(int shareMode, uint flags, long duration, long period, IntPtr format, IntPtr session);
        [PreserveSig] int GetBufferSize(out uint frames);
        [PreserveSig] int GetStreamLatency(out long latency);
        [PreserveSig] int GetCurrentPadding(out uint frames);
        [PreserveSig] int IsFormatSupported(int shareMode, IntPtr format, out IntPtr closestMatch);
        [PreserveSig] int GetMixFormat(out IntPtr format);
        [PreserveSig] int GetDevicePeriod(out long standard, out long minimum);
        [PreserveSig] int Start();
        [PreserveSig] int Stop();
        [PreserveSig] int Reset();
        [PreserveSig] int SetEventHandle(IntPtr handle);
        [PreserveSig] int GetService(ref Guid type, [MarshalAs(UnmanagedType.IUnknown)] out object service);
    }

    [ComImport, Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface ICaptureClient
    {
        [PreserveSig] int GetBuffer(out IntPtr buffer, out uint frames, out uint flags, out ulong position, out ulong timestamp);
        [PreserveSig] int ReleaseBuffer(uint frames);
        [PreserveSig] int GetNextPacketSize(out uint frames);
    }
}
