using Microsoft.UI.Xaml;
using System;

namespace GitQuickly.Services
{
    public static class UiModeService
    {
        public const string SettingsKey = "UiMode";

        public static UiMode Current { get; private set; } = UiMode.Classic;

        public static event EventHandler? ModeChanged;

        public static void Load()
        {
            Current = Parse(SettingsService.Get(SettingsKey));
            ApplyResourceDictionaries();
        }

        public static void Set(UiMode mode, bool persist = true)
        {
            if (Current == mode) return;

            Current = mode;
            if (persist)
            {
                SettingsService.Set(SettingsKey, ((int)mode).ToString());
            }

            ApplyResourceDictionaries();
            ModeChanged?.Invoke(null, EventArgs.Empty);
        }

        public static bool RequiresRestartToApplyShell(UiMode previous, UiMode next) =>
            previous != next;

        private static UiMode Parse(string? value)
        {
            if (int.TryParse(value, out int n) && Enum.IsDefined(typeof(UiMode), n))
            {
                return (UiMode)n;
            }

            if (string.Equals(value, nameof(UiMode.Motrix), StringComparison.OrdinalIgnoreCase))
            {
                return UiMode.Motrix;
            }

            return UiMode.Classic;
        }

        private static void ApplyResourceDictionaries()
        {
            var appResources = Application.Current.Resources;
            var merged = appResources.MergedDictionaries;

            ResourceDictionary? motrixDict = null;
            for (int i = merged.Count - 1; i >= 0; i--)
            {
                if (merged[i].Source?.OriginalString.EndsWith("Styles/MotrixTheme.xaml", StringComparison.OrdinalIgnoreCase) == true)
                {
                    motrixDict = merged[i];
                    merged.RemoveAt(i);
                }
            }

            if (Current == UiMode.Motrix)
            {
                merged.Add(new ResourceDictionary { Source = new Uri("ms-appx:///Styles/MotrixTheme.xaml") });
            }
        }
    }
}