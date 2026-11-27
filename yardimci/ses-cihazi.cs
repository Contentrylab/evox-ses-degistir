// evoX "Ses Değiştir" eklentisi için yardımcı.
//   ses-cihazi.exe list         -> her satır: <id>\t<ad>   (etkin çıkış cihazları, UTF-8)
//   ses-cihazi.exe get          -> varsayılan çıkış cihazının id'si
//   ses-cihazi.exe set <id>     -> varsayılan çıkışı (tüm roller) <id> yapar
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCom { }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
    int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);
    int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
}
[Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceCollection { int GetCount(out int count); int Item(int index, out IMMDevice device); }
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
    int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o);
    int OpenPropertyStore(int access, out IPropertyStore store);
    int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
}
[Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPropertyStore { int GetCount(out int c); int GetAt(int i, out PropertyKey k); int GetValue(ref PropertyKey k, out PropVariant v); }
[StructLayout(LayoutKind.Sequential)] struct PropertyKey { public Guid fmtid; public int pid; }
[StructLayout(LayoutKind.Explicit)] struct PropVariant { [FieldOffset(0)] public short vt; [FieldOffset(8)] public IntPtr ptr; }
[ComImport, Guid("870af99c-171d-4f9e-af0d-e63df40c2bc9")] class PolicyConfigClient { }
[Guid("f8679f50-850a-41cf-9c72-430f290290c8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPolicyConfig {
    int GetMixFormat(); int GetDeviceFormat(); int ResetDeviceFormat(); int SetDeviceFormat();
    int GetProcessingPeriod(); int SetProcessingPeriod(); int GetShareMode(); int SetShareMode();
    int GetPropertyValue(); int SetPropertyValue();
    int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string id, int role);
    int SetEndpointVisibility();
}

static class Program {
    static string Name(IMMDevice d) {
        IPropertyStore s; d.OpenPropertyStore(0, out s);
        var key = new PropertyKey { fmtid = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), pid = 14 };
        PropVariant v; s.GetValue(ref key, out v);
        return v.ptr == IntPtr.Zero ? "" : Marshal.PtrToStringUni(v.ptr);
    }

    static int Main(string[] args) {
        var stdout = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)) { AutoFlush = true };
        try {
            string cmd = args.Length > 0 ? args[0].ToLowerInvariant() : "";
            var en = (IMMDeviceEnumerator)new MMDeviceEnumeratorCom();
            if (cmd == "list") {
                IMMDeviceCollection col; en.EnumAudioEndpoints(0, 1, out col);
                int n; col.GetCount(out n);
                for (int i = 0; i < n; i++) {
                    IMMDevice d; col.Item(i, out d);
                    string id; d.GetId(out id);
                    stdout.WriteLine(id + "\t" + Name(d));
                }
                return 0;
            }
            if (cmd == "get") {
                IMMDevice cur; en.GetDefaultAudioEndpoint(0, 1, out cur);
                string id; cur.GetId(out id);
                stdout.WriteLine(id);
                return 0;
            }
            if (cmd == "set" && args.Length > 1) {
                var pc = (IPolicyConfig)new PolicyConfigClient();
                for (int role = 0; role < 3; role++) Marshal.ThrowExceptionForHR(pc.SetDefaultEndpoint(args[1], role));
                stdout.WriteLine("ok");
                return 0;
            }
            Console.Error.WriteLine("kullanım: ses-cihazi.exe list | get | set <id>");
            return 2;
        } catch (Exception e) {
            Console.Error.WriteLine(e.Message);
            return 1;
        }
    }
}
