using System;
using System.IO;
using Windows.UI.ViewManagement;

// One read-only WinRT subscription for the window. Closing the pipe releases it
// even if the Electron process has gone away without sending a shutdown message.
internal static class ScrollbarPolicy
{
    private static readonly object Gate = new object();

    private static void Publish(UISettings settings, UISettingsAutoHideScrollBarsChangedEventArgs args)
    {
        lock (Gate)
        {
            string value;
            try { value = settings.AutoHideScrollBars ? "auto" : "always"; }
            catch (Exception) { value = "native"; }
            try { Console.WriteLine(value); }
            catch (IOException) { /* Parent closed its pipe. */ }
        }
    }

    [MTAThread]
    private static int Main()
    {
        try
        {
            var settings = new UISettings();
            settings.AutoHideScrollBarsChanged += Publish;
            try
            {
                Publish(settings, null);
                while (Console.ReadLine() == "refresh") Publish(settings, null);
            }
            finally { settings.AutoHideScrollBarsChanged -= Publish; }
            return 0;
        }
        catch (Exception) { return 1; }
    }
}
