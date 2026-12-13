using Microsoft.UI;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using System;
using Windows.Graphics;

namespace GitQuickly
{
    public sealed partial class SplashWindow : Window
    {
        private const int WindowWidth = 480;
        private const int WindowHeight = 600;

        public event EventHandler? SplashCompleted;

        public SplashWindow()
        {
            InitializeComponent();
            ConfigureWindow();
            Activated += SplashWindow_Activated;
        }

        private bool _animationStarted;

        private void SplashWindow_Activated(object sender, WindowActivatedEventArgs args)
        {
            // 首次激活时启动动画（Activated 是 Window 自带事件，比依赖 RootGrid.Loaded 更稳定）
            if (_animationStarted) return;
            _animationStarted = true;
            SplashStoryboard.Begin();
        }

        private void ConfigureWindow()
        {
            Title = "GitQuickly";

            var appWindow = AppWindow;
            appWindow.Resize(new SizeInt32 { Width = WindowWidth, Height = WindowHeight });

            var presenter = appWindow.Presenter as OverlappedPresenter;
            if (presenter != null)
            {
                presenter.IsResizable = false;
                presenter.IsMaximizable = false;
                presenter.IsMinimizable = false;
            }

            CenterWindow();
        }

        private void CenterWindow()
        {
            try
            {
                var appWindow = AppWindow;
                var displayArea = DisplayArea.GetFromWindowId(appWindow.Id, DisplayAreaFallback.Primary);
                var workArea = displayArea.WorkArea;

                int x = (workArea.Width - WindowWidth) / 2;
                int y = (workArea.Height - WindowHeight) / 2;
                appWindow.Move(new PointInt32(x, y));
            }
            catch
            {
                /* 居中失败不阻塞启动流程 */
            }
        }

        private void SplashStoryboard_Completed(object sender, object e)
        {
            // 启动动画完成 → 开始淡出
            FadeOutStoryboard.Begin();
        }

        private void FadeOutStoryboard_Completed(object sender, object e)
        {
            // 淡出完成 → 通知 App 切换到主窗口
            SplashCompleted?.Invoke(this, EventArgs.Empty);
            Close();
        }
    }
}
