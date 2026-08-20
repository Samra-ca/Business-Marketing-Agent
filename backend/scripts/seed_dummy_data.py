"""
Seed dummy data for all pages - run in DEV mode.
Usage: python scripts/seed_dummy_data.py
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import config
from app import firebase
from app.db import insert_record, log_activity, list_records

DEV_UID = config.DEV_USER_ID  # "demo-user"

# ============ CAMPAIGNS ============
campaigns = [
    {
        "id": "camp-1",
        "name": "Summer Sale 2026",
        "business_type": "restaurant",
        "type": "promotional",
        "platform": "facebook",
        "content": "🌞 Summer is here! Enjoy 20% OFF all burgers this weekend. Use code SUMMER20 at checkout. Limited time only!",
        "status": "published",
        "schedule_time": None,
        "published_at": "2026-08-15T10:00:00.000Z",
        "metadata": {"published_at": "2026-08-15T10:00:00.000Z", "created_via": "create-campaign"},
        "engagement": {"likes": 145, "comments": 23, "shares": 18, "reach": 12500},
        "media_urls": ["https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800"],
    },
    {
        "id": "camp-2",
        "name": "New Gym Membership Drive",
        "business_type": "gym",
        "type": "promotional",
        "platform": "instagram",
        "content": "💪 Get fit this summer! First month FREE for new members. Join our community of 500+ fitness lovers. Link in bio!",
        "status": "published",
        "schedule_time": None,
        "published_at": "2026-08-12T14:30:00.000Z",
        "metadata": {"published_at": "2026-08-12T14:30:00.000Z", "created_via": "create-campaign"},
        "engagement": {"likes": 892, "comments": 67, "shares": 45, "reach": 28400},
        "media_urls": ["https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800"],
    },
    {
        "id": "camp-3",
        "name": "Weekend Flash Sale",
        "business_type": "shop",
        "type": "promotional",
        "platform": "facebook",
        "content": "⚡ FLASH SALE: 50% OFF all summer dresses! Today only. Shop now before stock runs out. #FlashSale #SummerFashion",
        "status": "scheduled",
        "schedule_time": "2026-08-25T10:00:00.000Z",
        "published_at": None,
        "metadata": {},
        "engagement": {},
        "media_urls": [],
    },
    {
        "id": "camp-4",
        "name": "Health Checkup Package",
        "business_type": "clinic",
        "type": "educational",
        "platform": "google_business",
        "content": "🏥 Annual health checkup starting at ₹999. Book your appointment today. Prevention is better than cure.",
        "status": "published",
        "schedule_time": None,
        "published_at": "2026-08-10T09:00:00.000Z",
        "metadata": {"published_at": "2026-08-10T09:00:00.000Z", "created_via": "create-campaign"},
        "engagement": {"views": 340, "clicks": 42, "calls": 8, "reach": 1200},
        "media_urls": [],
    },
    {
        "id": "camp-5",
        "name": "Diwali Special Offer Draft",
        "business_type": "restaurant",
        "type": "brand_story",
        "platform": "instagram",
        "content": "🪔 Celebrate Diwali with us! Special thali menu for the festival season. Book your table now.",
        "status": "draft",
        "schedule_time": None,
        "published_at": None,
        "metadata": {},
        "engagement": {},
        "media_urls": [],
    },
]

# ============ SOCIAL POSTS ============
social_posts = [
    {
        "id": "post-1",
        "business_type": "restaurant",
        "campaign_type": "promotional",
        "platform": "facebook",
        "content": "🍔 Burger lovers! Our new Spicy Chicken Burger is here. Taste the heat! Order now and get a FREE coke. #NewMenu #SpicyBurger",
        "status": "published",
        "schedule_time": None,
        "published_at": "2026-08-14T12:00:00.000Z",
        "engagement": {"likes": 234, "comments": 31, "shares": 19, "reach": 8500},
        "media_urls": ["https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=800"],
    },
    {
        "id": "post-2",
        "business_type": "gym",
        "campaign_type": "educational",
        "platform": "instagram",
        "content": "🧘‍♀️ Morning yoga improves flexibility by 40% in just 2 weeks. Join our 6 AM class - only 3 spots left! DM to book.",
        "status": "published",
        "schedule_time": None,
        "published_at": "2026-08-13T06:30:00.000Z",
        "engagement": {"likes": 567, "comments": 44, "shares": 28, "reach": 14200},
        "media_urls": ["https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800"],
    },
    {
        "id": "post-3",
        "business_type": "shop",
        "campaign_type": "engagement",
        "platform": "facebook",
        "content": "🎉 Contest Time! Tag a friend who needs this summer dress. Winner gets it FREE. Ends Sunday!",
        "status": "scheduled",
        "schedule_time": "2026-08-24T18:00:00.000Z",
        "published_at": None,
        "engagement": {},
        "media_urls": ["https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800"],
    },
]

# ============ EMAIL CAMPAIGNS ============
email_campaigns = [
    {
        "id": "email-1",
        "subject": "🌞 Summer Sale - 20% Off Everything!",
        "template": "promotional",
        "business_name": "LocalAI Bistro",
        "recipient_count": 1240,
        "status": "sent",
        "created_at": "2026-08-10T10:00:00.000Z",
        "sent_at": "2026-08-10T10:05:00.000Z",
        "engagement": {"delivered": 1185, "opened": 355, "clicked": 89},
        "content": "Dear customer, enjoy 20% off all items this weekend...",
    },
    {
        "id": "email-2",
        "subject": "💪 New Member Special - First Month Free",
        "template": "promotional",
        "business_name": "FitLife Gym",
        "recipient_count": 890,
        "status": "draft",
        "created_at": "2026-08-15T09:00:00.000Z",
        "sent_at": None,
        "engagement": {},
        "content": "Hi there, join our community and get your first month absolutely free...",
    },
]

# ============ WHATSAPP MESSAGES ============
whatsapp_messages = [
    {
        "id": "wa-1",
        "business_type": "restaurant",
        "campaign_type": "promotional",
        "phone": "+15551234001",
        "message": "🎉 Weekend Special! 20% off all pizzas. Order now: https://bit.ly/order-pizza",
        "status": "sent",
        "schedule_time": None,
        "created_at": "2026-08-13T16:00:00.000Z",
        "sent_at": "2026-08-13T16:01:00.000Z",
        "engagement": {"delivered": 138, "read": 98, "replied": 12},
    },
    {
        "id": "wa-2",
        "business_type": "shop",
        "campaign_type": "promotional",
        "phone": "+15551234003",
        "message": "🛍️ Flash Sale Alert! 50% off summer collection. Ends tonight. Shop: https://bit.ly/summer-sale",
        "status": "scheduled",
        "schedule_time": "2026-08-24T20:00:00.000Z",
        "created_at": "2026-08-15T11:00:00.000Z",
        "sent_at": None,
        "engagement": {},
    },
]

# ============ GOOGLE POSTS ============
google_posts = [
    {
        "id": "gp-1",
        "business_type": "clinic",
        "campaign_type": "engagement",
        "content": "🏥 Free blood pressure check this Friday 10 AM - 2 PM. Walk-ins welcome. Your health matters!",
        "post_type": "update",
        "button_label": "Learn more",
        "cta_url": "https://clinic.example.com/bp-check",
        "image_url": "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800",
        "status": "published",
        "schedule_time": None,
        "published_at": "2026-08-11T09:00:00.000Z",
        "engagement": {"views": 560, "clicks": 67, "calls": 14},
    },
    {
        "id": "gp-2",
        "business_type": "restaurant",
        "campaign_type": "promotional",
        "content": "🍕 New menu launch! Try our artisanal pizzas. 15% off for Google Maps users. Show this post.",
        "post_type": "offer",
        "button_label": "Order online",
        "cta_url": "https://bistro.example.com/order",
        "image_url": "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=800",
        "status": "published",
        "schedule_time": None,
        "published_at": "2026-08-14T11:00:00.000Z",
        "engagement": {"views": 890, "clicks": 124, "calls": 23},
    },
    {
        "id": "gp-3",
        "business_type": "gym",
        "campaign_type": "educational",
        "content": "🧘 Free trial class this Saturday. No experience needed. Bring a friend!",
        "post_type": "event",
        "button_label": "Sign up",
        "cta_url": "https://gym.example.com/trial",
        "image_url": None,
        "status": "draft",
        "schedule_time": None,
        "published_at": None,
        "engagement": {},
    },
]

# ============ ACTIVITIES ============
activities = [
    {"type": "campaign_created", "message": "Campaign 'Summer Sale 2026' created", "created_at": "2026-08-10T09:00:00.000Z", "campaign_id": "camp-1"},
    {"type": "campaign_published", "message": "Campaign 'Summer Sale 2026' published", "created_at": "2026-08-15T10:00:00.000Z", "campaign_id": "camp-1"},
    {"type": "post_published", "message": "Post published on Facebook", "created_at": "2026-08-14T12:00:00.000Z", "post_id": "post-1"},
    {"type": "email_sent", "message": "Email campaign sent to 1240 recipients", "created_at": "2026-08-10T10:05:00.000Z", "email_id": "email-1"},
    {"type": "whatsapp_sent", "message": "WhatsApp message sent to +15551234001", "created_at": "2026-08-13T16:01:00.000Z", "message_id": "wa-1"},
    {"type": "google_post_published", "message": "Google Business post published", "created_at": "2026-08-11T09:00:00.000Z", "post_id": "gp-1"},
    {"type": "campaign_created", "message": "Campaign 'New Gym Membership Drive' created", "created_at": "2026-08-10T08:00:00.000Z", "campaign_id": "camp-2"},
    {"type": "campaign_published", "message": "Campaign 'New Gym Membership Drive' published", "created_at": "2026-08-12T14:30:00.000Z", "campaign_id": "camp-2"},
    {"type": "campaign_created", "message": "Campaign 'Weekend Flash Sale' created", "created_at": "2026-08-15T09:30:00.000Z", "campaign_id": "camp-3"},
    {"type": "settings_updated", "message": "Business settings updated", "created_at": "2026-08-14T15:00:00.000Z"},
]

# ============ SETTINGS ============
settings = {
    "business_name": "LocalAI Bistro",
    "business_email": "hello@localaibistro.com",
    "business_address": "123 Main St, Downtown, City",
    "business_description": "Your favorite local bistro serving fresh, delicious meals since 2020.",
    "platforms": {
        "facebook": {"enabled": True, "page_id": "123456789", "access_token": "fake-token-fb"},
        "instagram": {"enabled": True, "business_account_id": "987654321", "access_token": "fake-token-ig"},
        "whatsapp": {"enabled": True, "phone_number_id": "1122334455", "access_token": "fake-token-wa"},
        "google": {"enabled": True, "location_id": "loc_555444", "access_token": "fake-token-gb"},
    },
    "logo_url": "https://lh3.googleusercontent.com/aida-public/AB6AXuAN-Sz8ceLOjkuH9ZS8FGLE0BuH76ITgJBo_WRx1_z5-AObs57W_wlUb8z7fCcXYQNTltcNek8M5AhsaJYcbhKDq0m10bBAJl3oz3TR7Lf_7Sl3rPZ0zjOsTlovLXAei1KpCm6zQ8byUN7i_3IABuYoA6ksEMUXVZsNRQ_bfcnuNISUGxZ2mxA4wLcAmzsHdLWs87yN5LjxFPLpPaNUzKN5cv87k3NNQNWiKqiehzW4da7-W_O5zkRv",
    "appearance": {"accent": "#4d41df", "font_size": "14px"},
    "ai_settings": {"default_tone": "promotional", "auto_generate": True},
}


def seed():
    print(f"Seeding data for user: {DEV_UID}")

    # Clear existing (optional - comment out if you want to keep)
    # For dev mode, we can just overwrite the JSON
    from app.db import _memory, _save_local
    _memory.clear()
    _save_local()

    # Insert campaigns
    for c in campaigns:
        insert_record("campaigns", DEV_UID, c)
        print(f"  + campaign: {c['name']} ({c['status']})")

    # Insert social posts
    for p in social_posts:
        insert_record("posts", DEV_UID, p)
        print(f"  + social post: {p['platform']} ({p['status']})")

    # Insert email campaigns
    for e in email_campaigns:
        insert_record("email_campaigns", DEV_UID, e)
        print(f"  + email: {e['subject'][:30]} ({e['status']})")

    # Insert whatsapp
    for w in whatsapp_messages:
        insert_record("whatsapp_messages", DEV_UID, w)
        print(f"  + whatsapp: {w['phone'][-4:]} ({w['status']})")

    # Insert google posts
    for g in google_posts:
        insert_record("google_posts", DEV_UID, g)
        print(f"  + google post: {g['post_type']} ({g['status']})")

    # Insert activities (sorted by time)
    for a in sorted(activities, key=lambda x: x["created_at"], reverse=True):
        log_activity(DEV_UID, a["type"], a["message"], {k: v for k, v in a.items() if k not in ("type", "message", "created_at")})
    print(f"  + {len(activities)} activities")

    # Insert settings
    insert_record("settings", DEV_UID, settings)
    print("  + settings")

    print("\nDone! Local DB: backend/data/local_db.json")
    print("Now refresh the frontend - all pages should show data.")


if __name__ == "__main__":
    if not firebase.is_dev_mode():
        print("ERROR: This script only works in DEV mode (no Firebase configured)")
        sys.exit(1)
    seed()