import os
import urllib.request
import urllib.parse
import time

def download_tts(text, filepath):
    # Skip if file already exists and is valid (> 5KB)
    if os.path.exists(filepath) and os.path.getsize(filepath) > 5000:
        print(f"Skipping: '{text}' (already downloaded)")
        return
        
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    
    encoded_text = urllib.parse.quote(text)
    url = f"https://translate.google.com/translate_tts?ie=UTF-8&tl=ar&client=tw-ob&q={encoded_text}"
    
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    }
    
    req = urllib.request.Request(url, headers=headers)
    try:
        # Added a 4-second timeout to prevent hanging connections
        with urllib.request.urlopen(req, timeout=4) as response:
            with open(filepath, 'wb') as f:
                f.write(response.read())
        print(f"Downloaded: '{text}' -> {filepath}")
        time.sleep(0.3)  # rate limit safety delay
    except Exception as e:
        print(f"Failed to download '{text}': {e}")

def main():
    print("Starting download of clean Arabic voices (optimized version)...")

    # 1. Numbers 1 to 20
    numbers = {
        1: 'واحد', 2: 'اثنان', 3: 'ثلاثة', 4: 'أربعة', 5: 'خمسة',
        6: 'ستة', 7: 'سبعة', 8: 'ثمانية', 9: 'تسعة', 10: 'عشرة',
        11: 'أحد عشر', 12: 'اثنا عشر', 13: 'ثلاثة عشر', 14: 'أربعة عشر', 15: 'خمسة عشر',
        16: 'ستة عشر', 17: 'سبعة عشر', 18: 'ثمانية عشر', 19: 'تسعة عشر', 20: 'عشرون'
    }
    
    for num_id, text in numbers.items():
        download_tts(text, f"assets/sounds/numbers/{num_id}.mp3")

    # 2. General Phrases
    phrases = {
        'welcome': 'مرحباً بك في مدينة الأرقام!',
        'choose_world': 'اختر عالماً من العوالم',
        'time_rest': 'حان وقت الراحة الآن يا بطل! لقد لعبنا بما يكفي اليوم.',
        'congrats_all': 'مبروك! لقد تعلمت الأرقام من واحد إلى عشرين!',
        'world1_complete': 'أحسنت! لقد أكملت عالم البداية',
        'world2_complete': 'رائع! لقد أكملت عالم الاكتشاف',
        'world3_complete': 'جميل! لقد أكملت عالم المغامرة',
        'world4_complete': 'بطل! لقد أكملت عالم الأبطال',
        'world5_complete': 'أنت بطل الأرقام من واحد إلى عشرين!'
    }
    
    for filename, text in phrases.items():
        download_tts(text, f"assets/sounds/phrases/{filename}.mp3")

    # 3. Encouragements
    encouragements = {
        'correct_1': 'أحسنت يا بطل!',
        'correct_2': 'ممتاز جداً!',
        'correct_3': 'عمل رائع!',
        'correct_4': 'أنت ذكي للغاية!',
        'correct_5': 'إجابة صحيحة!',
        'wrong_1': 'لا بأس، حاول مرة أخرى.',
        'wrong_2': 'جرب مرة ثانية يا بطل.',
        'wrong_3': 'اقتربت كثيراً! حاول مجدداً.'
    }
    
    for filename, text in encouragements.items():
        download_tts(text, f"assets/sounds/encouragements/{filename}.mp3")

    # 4. Balloon targets 1 to 20
    for num_id, num_name in numbers.items():
        text = f"فرقع البالون الذي يحمل الرقم {num_name}"
        download_tts(text, f"assets/sounds/phrases/balloon_target_{num_id}.mp3")

    # 5. Feed targets 1 to 20
    feed_names = {
        1: 'واحداً', 2: 'اثنين', 3: 'ثلاثة', 4: 'أربعة', 5: 'خمسة',
        6: 'ستة', 7: 'سبعة', 8: 'ثمانية', 9: 'تسعة', 10: 'عشرة',
        11: 'أحد عشر', 12: 'اثنا عشر', 13: 'ثلاثة عشر', 14: 'أربعة عشر', 15: 'خمسة عشر',
        16: 'ستة عشر', 17: 'سبعة عشر', 18: 'ثمانية عشر', 19: 'تسعة عشر', 20: 'عشرون'
    }
    for num_id, num_name in feed_names.items():
        text = f"أنا جائع جداً، أطعمني {num_name}"
        download_tts(text, f"assets/sounds/phrases/feed_target_{num_id}.mp3")

    print("\n🎉 All clean voices downloaded successfully!")

if __name__ == "__main__":
    main()
