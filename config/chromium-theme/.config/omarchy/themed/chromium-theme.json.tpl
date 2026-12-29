{
  "manifest_version": 3,
  "name": "Omarchy",
  "version": "1.0",
  "theme": {
    "colors": {
      "frame": [{{ background_rgb }}],
      "frame_inactive": [{{ background_rgb }}],
      "tab_background_text": [{{ mix_rgb foreground background 20% }}],
      "toolbar": [{{ mix_rgb background foreground 5% }}],
      "tab_text": [{{ foreground_rgb }}],
      "toolbar_text": [{{ foreground_rgb }}],
      "toolbar_button_icon": [{{ foreground_rgb }}],
      "bookmark_text": [{{ foreground_rgb }}],
      "omnibox_text": [{{ foreground_rgb }}],
      "ntp_background": [{{ background_rgb }}],
      "ntp_text": [{{ foreground_rgb }}]
    }
  }
}
