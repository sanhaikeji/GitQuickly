using System;

namespace GitQuickly.Helpers
{
    public static class ByteSizeFormatter
    {
        private static readonly string[] Units = ["B", "KB", "MB", "GB", "TB"];

        public static string Format(long bytes)
        {
            if (bytes < 0) bytes = 0;
            double size = bytes;
            var unit = 0;
            while (size >= 1024 && unit < Units.Length - 1)
            {
                size /= 1024;
                unit++;
            }

            return unit == 0
                ? $"{bytes} {Units[unit]}"
                : $"{size:0.##} {Units[unit]}";
        }

        public static string FormatProgress(long downloaded, long total)
        {
            if (total > 0)
            {
                return $"{Format(downloaded)} / {Format(total)}";
            }

            return downloaded > 0 ? Format(downloaded) : "—";
        }
    }
}