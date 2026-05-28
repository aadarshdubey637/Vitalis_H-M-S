import json
import os
from flask import session

translations_dir = os.path.dirname(__file__)

def load_translations(lang):
    lang_file = os.path.join(translations_dir, f'{lang}.json')
    if os.path.exists(lang_file):
        with open(lang_file, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {}

def get_translation(key, lang=None, **kwargs):
    from flask import g
    if lang is None:
        lang = session.get('language', 'en')

    # Use g.translations if available to avoid reloading file
    if hasattr(g, 'translations') and g.current_lang == lang:
        translations = g.translations
    else:
        translations = load_translations(lang)

    # Handle nested keys like 'login.title'
    keys = key.split('.')
    value = translations
    for k in keys:
        if isinstance(value, dict):
            value = value.get(k, key)
        else:
            value = key
            break
    
    if value == key:
        return key

    if kwargs:
        try:
            return value.format(**kwargs)
        except (KeyError, ValueError):
            pass

    return value

def get_available_translations():
    translations = {}
    for file in os.listdir(translations_dir):
        if file.endswith('.json'):
            lang_code = file.replace('.json', '')
            with open(os.path.join(translations_dir, file), 'r', encoding='utf-8') as f:
                data = json.load(f)
                translations[lang_code] = data.get('language_name', lang_code)
    return translations

def get_text(key, **kwargs):
    return get_translation(key, **kwargs)
