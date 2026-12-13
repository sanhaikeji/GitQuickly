using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;

namespace GitQuickly.Services
{
    public static class SettingsService
    {
        private static readonly string SettingsPath = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "GitQuickly",
            "settings.json");

        private static Dictionary<string, string> Load()
        {
            try
            {
                if (File.Exists(SettingsPath))
                {
                    var json = File.ReadAllText(SettingsPath);
                    return JsonSerializer.Deserialize<Dictionary<string, string>>(json) ?? new Dictionary<string, string>();
                }
            }
            catch { }
            return new Dictionary<string, string>();
        }

        private static void Save(Dictionary<string, string> settings)
        {
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(SettingsPath)!);
                var json = JsonSerializer.Serialize(settings, new JsonSerializerOptions { WriteIndented = true });
                File.WriteAllText(SettingsPath, json);
            }
            catch { }
        }

        public static string? Get(string key)
        {
            var settings = Load();
            return settings.TryGetValue(key, out var value) ? value : null;
        }

        public static void Set(string key, string value)
        {
            var settings = Load();
            settings[key] = value;
            Save(settings);
        }
    }
}
