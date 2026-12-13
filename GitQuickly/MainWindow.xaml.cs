using GitQuickly.Services;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Animation;
using System;

namespace GitQuickly
{
    public sealed partial class MainWindow : Window
    {
        public MainWindow()
        {
            InitializeComponent();
            UiModeService.ModeChanged += (_, _) => ApplyShellForCurrentMode();
            InitializeWindow();
        }

        private void InitializeWindow()
        {
            Title = "GitQuickly";
            SystemBackdrop = new Microsoft.UI.Xaml.Media.MicaBackdrop();

            var appWindow = AppWindow;
            appWindow.Resize(new Windows.Graphics.SizeInt32 { Width = 1200, Height = 860 });

            var presenter = appWindow.Presenter as Microsoft.UI.Windowing.OverlappedPresenter;
            if (presenter != null)
            {
                presenter.IsResizable = true;
                presenter.IsMaximizable = true;
            }

            ApplyShellForCurrentMode();

            bool motrix = UiModeService.Current == UiMode.Motrix;
            var startPage = motrix ? typeof(TasksPage) : typeof(DownloadPage);
            ContentFrame.Navigate(startPage, null, CreateTransition());

            if (motrix)
            {
                NavTasks.IsSelected = true;
            }
            else
            {
                NavDownload.IsSelected = true;
            }
        }

        private void ApplyShellForCurrentMode()
        {
            bool motrix = UiModeService.Current == UiMode.Motrix;

            RootNavigationView.PaneTitle = motrix ? string.Empty : "GitQuickly";
            RootNavigationView.OpenPaneLength = motrix ? 220 : 320;
            NavDownload.Content = motrix ? "新建" : "下载";
        }

        private void RootNavigationView_SelectionChanged(NavigationView sender, NavigationViewSelectionChangedEventArgs args)
        {
            if (args.SelectedItem is NavigationViewItem item && item.Tag is string tag)
            {
                var pageType = Type.GetType($"GitQuickly.{tag}");
                if (pageType != null && ContentFrame.CurrentSourcePageType != pageType)
                {
                    ContentFrame.Navigate(pageType, null, CreateTransition());
                }
            }
        }

        public void NavigateTo(Type pageType)
        {
            if (ContentFrame.CurrentSourcePageType != pageType)
            {
                ContentFrame.Navigate(pageType, null, CreateTransition());
            }

            foreach (var item in RootNavigationView.MenuItems)
            {
                if (item is NavigationViewItem navItem && navItem.Tag is string tag)
                {
                    var navPageType = Type.GetType($"GitQuickly.{tag}");
                    if (navPageType == pageType)
                    {
                        RootNavigationView.SelectedItem = navItem;
                        break;
                    }
                }
            }
        }

        private static NavigationTransitionInfo CreateTransition()
        {
            if (UiModeService.Current == UiMode.Motrix)
            {
                return new EntranceNavigationTransitionInfo();
            }

            return new SuppressNavigationTransitionInfo();
        }
    }
}