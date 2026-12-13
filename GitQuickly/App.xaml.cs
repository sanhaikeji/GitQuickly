using GitQuickly.Services;
using Microsoft.UI.Xaml;
using System;
using System.IO;

namespace GitQuickly
{
    public partial class App : Application
    {
        public static Window? MainWindow { get; private set; }

        public App()
        {
            InitializeComponent();
            UiModeService.Load();
            UnhandledException += OnUnhandledException;
        }

        private void OnUnhandledException(object sender, Microsoft.UI.Xaml.UnhandledExceptionEventArgs e)
        {
            var path = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GitQuickly", "crash.log");
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            File.WriteAllText(path, $"{DateTime.Now:O}\n{e.Message}\n{e.Exception}\n");
        }

        protected override void OnLaunched(LaunchActivatedEventArgs args)
        {
            try
            {
                var splash = new SplashWindow();
                splash.SplashCompleted += (s, e) =>
                {
                    try
                    {
                        MainWindow = new MainWindow();
                        MainWindow.Activate();
                    }
                    catch (Exception ex)
                    {
                        WriteLaunchLog(ex);
                    }
                };
                splash.Activate();
            }
            catch (Exception ex)
            {
                WriteLaunchLog(ex);
                // Splash 启动失败时直接打开主窗口作为兜底
                try
                {
                    MainWindow = new MainWindow();
                    MainWindow.Activate();
                }
                catch { /* 兜底也失败则无能为力 */ }
            }
        }

        private static void WriteLaunchLog(Exception ex)
        {
            try
            {
                var path = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GitQuickly", "launch.log");
                Directory.CreateDirectory(Path.GetDirectoryName(path)!);
                File.WriteAllText(path, $"{DateTime.Now:O}\n{ex}\n");
            }
            catch { /* 日志写入失败不阻塞 */ }
        }
    }
}
