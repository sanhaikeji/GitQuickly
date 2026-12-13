using GitQuickly.Services;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using System;
using System.IO;
using System.Reflection;
using Windows.Storage.Pickers;
using WinRT.Interop;

namespace GitQuickly
{
    public sealed partial class SettingsPage : Page
    {
        private bool _suppressUiModeChange;

        public SettingsPage()
        {
            InitializeComponent();
            LoadSettings();
        }

        private void LoadSettings()
        {
            string defaultFolder = SettingsService.Get("DefaultDownloadFolder")
                ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
            DefaultFolderTextBox.Text = defaultFolder;

            if (SettingsService.Get("DefaultThreadCount") is string threadText && int.TryParse(threadText, out int threadCount))
            {
                threadCount = Math.Clamp(threadCount, 1, 64);
                DefaultThreadCountTextBox.Text = threadCount.ToString();
            }
            else
            {
                DefaultThreadCountTextBox.Text = "4";
            }

            _suppressUiModeChange = true;
            if (UiModeService.Current == UiMode.Motrix)
            {
                MotrixModeRadio.IsChecked = true;
            }
            else
            {
                ClassicModeRadio.IsChecked = true;
            }
            _suppressUiModeChange = false;

            var version = Assembly.GetExecutingAssembly().GetName().Version;
            VersionTextBlock.Text = $"版本：{version}";
        }

        private async void BrowseButton_Click(object sender, RoutedEventArgs e)
        {
            var picker = new FolderPicker
            {
                SuggestedStartLocation = PickerLocationId.Downloads,
                ViewMode = PickerViewMode.List
            };
            picker.FileTypeFilter.Add("*");

            if (App.MainWindow != null)
            {
                InitializeWithWindow.Initialize(picker, WindowNative.GetWindowHandle(App.MainWindow));
            }

            var folder = await picker.PickSingleFolderAsync();
            if (folder != null)
            {
                DefaultFolderTextBox.Text = folder.Path;
                SaveSetting("DefaultDownloadFolder", folder.Path);
            }
        }

        private void DefaultThreadCountTextBox_TextChanged(object sender, TextChangedEventArgs e)
        {
            if (int.TryParse(DefaultThreadCountTextBox.Text, out int value))
            {
                value = Math.Clamp(value, 1, 64);
                SaveSetting("DefaultThreadCount", value.ToString());
            }
        }

        private async void UiModeRadioButtons_SelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (_suppressUiModeChange) return;

            var previous = UiModeService.Current;
            var next = MotrixModeRadio.IsChecked == true ? UiMode.Motrix : UiMode.Classic;
            if (previous == next) return;

            UiModeService.Set(next);

            if (UiModeService.RequiresRestartToApplyShell(previous, next))
            {
                var dialog = new ContentDialog
                {
                    Title = "界面模式已切换",
                    Content = "配色与动画已更新。若要完全应用侧栏与默认首页布局，请关闭并重新打开 GitQuickly。",
                    CloseButtonText = "知道了",
                    XamlRoot = XamlRoot
                };
                await dialog.ShowAsync();
            }
        }

        private static void SaveSetting(string key, string value)
        {
            SettingsService.Set(key, value);
        }
    }
}