using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;

internal static class Recall {
    const string Url = "http://127.0.0.1:5187/";
    static bool Available() {
        var request = (HttpWebRequest)WebRequest.Create(Url);
        request.Timeout = 650;
        request.Proxy = null;
        request.AllowAutoRedirect = false;
        try {
            using (var reply = request.GetResponse())
            using (var input = new StreamReader(reply.GetResponseStream())) {
                if (input.ReadToEnd().Contains("<title>Recall · NeetCode 150</title>")) return true;
                throw new Exception("Another app is using port 5187. Close that app and start Recall again.");
            }
        } catch (WebException) { return false; }
    }

    [STAThread]
    static void Main() {
        try {
            if (!Available()) {
                var folder = AppDomain.CurrentDomain.BaseDirectory;
                if (!File.Exists(Path.Combine(folder, "dist", "index.html")))
                    throw new Exception("The app build is missing. Restore Recall's dist folder, then try again.");
                var node = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "nodejs", "node.exe");
                if (!File.Exists(node)) throw new Exception("Install Node.js for Windows in Program Files to run Recall.");
                var start = new ProcessStartInfo(node, "desktop/serve.mjs") {
                    WorkingDirectory = folder, UseShellExecute = false,
                    CreateNoWindow = true, WindowStyle = ProcessWindowStyle.Hidden
                };
                using (var server = Process.Start(start)) {
                    for (int i=0; i<40; i++) {
                        Thread.Sleep(170);
                        if (Available()) break;
                        if (server.HasExited || i==39) throw new Exception("Could not start Recall on " + Url + ". Check whether port 5187 is occupied.");
                    }
                }
            }
            Process.Start(new ProcessStartInfo(Url) { UseShellExecute = true });
        } catch (Exception err) {
            MessageBox.Show(err.Message, "Recall", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }
}
