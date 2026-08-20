"""
Marketing content generator.

Primary path: live Google Gemini (when GEMINI_API_KEY is configured).
Fallback: curated templates so the app still works in local dev/demo.
"""

from __future__ import annotations

import logging
import random
from datetime import datetime, timezone
from typing import Dict, List, Optional

from ..config import CAMPAIGN_TYPES, BUSINESS_TYPES, PLATFORMS
from . import gemini_client

logger = logging.getLogger("content-generator")


class ContentGenerator:
    """Generate marketing content via Gemini with a template fallback."""

    def __init__(self):
        self.templates = self._build_templates()

    # ------------------------------------------------------------------
    def _build_templates(self) -> Dict[str, List[str]]:
        return {
            "restaurant_promotional": [
                "Indulge in our {cuisine} cuisine! Special offer: {offer} 🍽️",
                "Experience fine dining at {restaurant}. Book your table now! 🌟",
                "New dish alert! Try our {dish} - available this week only. 🆕",
                "Craving something delicious? Visit {restaurant} today! 😋",
                "Family dinner night? {restaurant} has the perfect menu! 👨‍👩‍👧‍👦",
            ],
            "restaurant_educational": [
                "Did you know? Our chefs use only the freshest ingredients! 🌿",
                "Learn the art of {cuisine} cooking at our special workshops! 👨‍🍳",
                "Wine pairing 101: Discover the perfect match for your meal 🍷",
            ],
            "restaurant_engagement": [
                "What's your favorite dish at {restaurant}? Tell us below! 💬",
                "Tag someone you'd love to dine with at {restaurant}! 📸",
                "Poll: What cuisine should we feature next week? 🗳️",
            ],
            "restaurant_brand_story": [
                "Since 2010, {restaurant} has been serving authentic {cuisine} cuisine...",
                "Our story began with a simple dream: to bring {cuisine} flavors to our community",
                "Family recipes passed down through generations - that's what makes {restaurant} special",
            ],
            "restaurant_testimonial": [
                "⭐ 'The best {cuisine} I've ever had!' - Happy Customer",
                "'Amazing service and incredible food!' - Google Review 5⭐",
                "'Will definitely come back again!' - Regular Customer",
            ],
            "gym_promotional": [
                "Get fit this season! Join {gym} and get {offer} 💪",
                "Transform your body with our {program} program! 🏋️",
                "New year, new you! Start your fitness journey at {gym} 🌟",
                "Join {gym} today and get your first month free! 🎉",
                "Shape your future at {gym} - where fitness meets community",
            ],
            "gym_educational": [
                "Did you know? Just 30 minutes of exercise daily boosts health! 🏃",
                "Nutrition tips: Pre-workout meals for maximum energy 🥗",
                "Recovery is key! Learn the best post-workout stretches 🧘",
                "5 exercises for a full body workout 💪",
                "The science of muscle growth explained 🧬",
            ],
            "gym_engagement": [
                "What's your fitness goal this month? Share below! 💪",
                "Tag your workout buddy who motivates you! 👊",
                "Vote: What class should we add next? 💪",
                "Share your progress photos! We want to celebrate with you 📸",
                "What's your favorite workout song? 🎵",
            ],
            "gym_brand_story": [
                "Founded by fitness enthusiasts, {gym} is more than a gym - it's a community",
                "Our mission: Make fitness accessible to everyone in our community",
                "From humble beginnings to the premier fitness center in town",
            ],
            "gym_testimonial": [
                "💪 'Lost 20 lbs in 3 months thanks to {gym}!' - Member Success Story",
                "'The trainers at {gym} are the best in town!' - Happy Member",
                "'I've never felt stronger!' - 5⭐ Review from a dedicated member",
            ],
            "shop_promotional": [
                "Summer sale is here! Up to {discount}% off on all items. 🛍️",
                "New collection just arrived at {shop}! Be the first to shop. 👗",
                "Exclusive offer: Buy one get one free at {shop} this week! 🎉",
                "Flash sale: {discount}% off everything for 24 hours only! ⚡",
                "New arrivals - the season's hottest trends at {shop} 🔥",
            ],
            "shop_educational": [
                "Style tips: How to wear this season's hottest trends! 👔",
                "Sustainable fashion: Why quality matters more than quantity 🌱",
                "Fabric guide: Learn about our premium materials 🧵",
                "How to style basics for any occasion 🎯",
                "The ultimate guide to building a versatile wardrobe 📚",
            ],
            "shop_engagement": [
                "What's your must-have item for the season? 🛍️",
                "Show us your style! Tag us in your outfit photos 📸",
                "Vote: What should we restock next? 🗳️",
                "How would you style this? Share your ideas! 💡",
                "Tag a friend who needs a wardrobe refresh! 👯",
            ],
            "shop_brand_story": [
                "From a small boutique to the community's favorite {shop}",
                "Quality, style, and affordability - our promise since 2015",
                "We believe fashion should be accessible to everyone",
            ],
            "shop_testimonial": [
                "⭐ 'Found the perfect outfit! Great quality and service!'",
                "'My go-to store for all my fashion needs' - Loyal Customer",
                "'Excellent customer service and amazing products!'",
            ],
            "clinic_promotional": [
                "Your health matters. Book a consultation at {clinic} today! 🏥",
                "Special health checkup package available at {clinic} 💉",
                "Feel better today! Visit {clinic} for expert care 🌟",
                "Comprehensive health packages starting at just ${price} 🏥",
                "Your wellness journey starts at {clinic}",
            ],
            "clinic_educational": [
                "Health tips: {tip} 🌿",
                "Did you know? Regular checkups can prevent major issues! 🔍",
                "Mental health matters: Tips for better wellbeing 🧠",
                "The importance of annual health screenings 📋",
                "5 signs you should see a doctor 🚨",
            ],
            "clinic_engagement": [
                "Share your wellness tips with our community! 💚",
                "What health topic should we cover next? 🗳️",
                "Tag someone who inspires you to stay healthy! 💪",
                "How do you stay healthy? Share your routine! 🌿",
                "What's your favorite way to de-stress? 🧘",
            ],
            "clinic_brand_story": [
                "Compassionate care since 2008 - that's the {clinic} promise",
                "Our team of experts is dedicated to your wellbeing",
                "We treat every patient like family at {clinic}",
            ],
            "clinic_testimonial": [
                "🏥 'Best medical care I've ever received!' - Patient Review",
                "'The doctors at {clinic} truly care about their patients'",
                "'Life-saving treatment and compassionate care'",
            ],
        }

    # ------------------------------------------------------------------
    def _build_prompt(
        self,
        business_type: str,
        platform: str,
        campaign_type: str,
        custom_prompt: Optional[str],
        business_name: str,
    ) -> str:
        biz = BUSINESS_TYPES.get(business_type, {}).get("name", business_type.title())
        plat = PLATFORMS.get(platform, {}).get("name", platform.title())
        ctype = CAMPAIGN_TYPES.get(campaign_type, {}).get("name", campaign_type.title())
        structure = CAMPAIGN_TYPES.get(campaign_type, {}).get("structure", "Hook → Value → CTA")
        themes = ", ".join(BUSINESS_TYPES.get(business_type, {}).get("content_themes", []))
        hashtags = " ".join(BUSINESS_TYPES.get(business_type, {}).get("hashtags", []))
        max_len = PLATFORMS.get(platform, {}).get("max_length", 1000)

        lines = [
            f"You are an expert marketing copywriter for a {biz} business named '{business_name}'.",
            f"Write a {ctype} {plat} post. Structure: {structure}.",
            f"Tone: enthusiastic, authentic, persuasive, engaging.",
            f"Keep it under {max_len} characters and 2-5 sentences.",
            f"Make it specific to {themes} — avoid generic filler.",
            f"End with a clear call to action.",
            "Return ONLY the final post text with no preamble, no quotes, and no markdown.",
        ]
        if platform == "instagram":
            lines.append(f"Add 3-5 relevant hashtags at the end, including {hashtags}.")
        elif platform == "whatsapp":
            lines.append("Format naturally for a WhatsApp broadcast, including a friendly greeting.")
        elif platform == "email":
            lines.append("Write with a solid subject line on the first line, then the body.")
        if custom_prompt:
            lines.append(f"Additional instruction from the user: {custom_prompt}")

        return "\n".join(lines)

    # ------------------------------------------------------------------
    def generate_content(
        self,
        business_type: str,
        platform: str,
        campaign_type: str,
        custom_prompt: Optional[str] = None,
        business_name: str = "Our Business",
    ) -> Dict:
        """Generate content: Gemini first, templates as fallback."""
        source = "template"
        content = None
        meta: Dict = {}
        model = None
        error = None

        if gemini_client.is_available():
            try:
                prompt = self._build_prompt(
                    business_type, platform, campaign_type, custom_prompt, business_name
                )
                res = gemini_client.generate(prompt)
                content = res["content"]
                model = res.get("model")
                source = "gemini"
            except Exception as exc:  # noqa: BLE001
                error = str(exc)
                logger.warning("Gemini generation failed, falling back to template: %s", exc)

        if content is None:
            content = self._generate_from_template(
                business_type, platform, campaign_type, custom_prompt, business_name
            )

        content = self._format_for_platform(content, platform)
        if campaign_type in ("promotional", "engagement"):
            content = self._optimize_for_engagement(content)

        meta = {
            "business_type": business_type,
            "platform": platform,
            "campaign_type": campaign_type,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "word_count": len(content.split()),
            "character_count": len(content),
            "generation_source": source,
        }
        if model:
            meta["model"] = model
        if error:
            meta["generation_error"] = error

        return {
            "content": content,
            "metadata": meta,
        }

    # ------------------------------------------------------------------
    def _generate_from_template(
        self,
        business_type: str,
        platform: str,
        campaign_type: str,
        custom_prompt: Optional[str],
        business_name: str,
    ) -> str:
        fillers = self._get_fillers(business_type, business_name)
        template_key = f"{business_type}_{campaign_type}"
        templates = self.templates.get(template_key) or self.templates.get(
            f"{business_type}_promotional",
            [f"Check out {business_name} for amazing offers! 🎉"],
        )
        template = random.choice(templates)
        try:
            return template.format(**fillers)
        except KeyError:
            return f"Check out {business_name} for amazing offers! 🎉"

    # ------------------------------------------------------------------
    def perfect_content(
        self,
        content: str,
        business_type: str = "restaurant",
        platform: str = "facebook",
        campaign_type: str = "promotional",
    ) -> Dict:
        """Polish/improve existing copy with Gemini; fallback returns it unchanged."""
        source = "template"
        text = content
        model = None
        error = None

        if not content or not content.strip():
            return {
                "content": "",
                "metadata": {
                    "generated_at": datetime.now(timezone.utc).isoformat(),
                    "generation_source": source,
                    "word_count": 0,
                    "character_count": 0,
                },
            }

        if gemini_client.is_available():
            try:
                biz = BUSINESS_TYPES.get(business_type, {}).get("name", business_type.title())
                plat = PLATFORMS.get(platform, {}).get("name", platform.title())
                max_len = PLATFORMS.get(platform, {}).get("max_length", 1000)
                prompt = (
                    f"You are an expert marketing copywriter for a {biz} business.\n"
                    f"Rewrite the following draft into a polished, high-converting {plat} post. "
                    f"Improve flow, grammar, tone and punch. Keep it under {max_len} characters "
                    "and the same core message.\n"
                    "Return ONLY the final post text with no preamble, no quotes, and no markdown.\n\n"
                    f"DRAFT:\n{content}"
                )
                res = gemini_client.generate(prompt, max_output_tokens=1200)
                text = res["content"]
                model = res.get("model")
                source = "gemini"
            except Exception as exc:  # noqa: BLE001
                error = str(exc)
                logger.warning("Gemini perfect failed, returning original: %s", exc)

        return {
            "content": text,
            "metadata": {
                "business_type": business_type,
                "platform": platform,
                "campaign_type": campaign_type,
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "word_count": len(text.split()),
                "character_count": len(text),
                "generation_source": source,
                "model": model,
                "generation_error": error,
            },
        }

    # ------------------------------------------------------------------
    def generate_variations(self, business_type, platform, campaign_type, count=3, business_name="Our Business") -> List[Dict]:
        results = []
        for _ in range(max(1, count)):
            r = self.generate_content(business_type, platform, campaign_type, business_name=business_name)
            results.append(r)
        return results

    # ------------------------------------------------------------------
    def _get_fillers(self, business_type: str, business_name: str) -> Dict:
        cuisines = ["Italian", "Mexican", "Japanese", "Chinese", "Indian", "French", "Thai", "Spanish"]
        dishes = ["pizza", "pasta", "sushi", "burger", "salad", "steak", "tacos", "ramen"]
        tips = [
            "Stay hydrated throughout the day 💧",
            "Get 7-8 hours of quality sleep 😴",
            "Exercise regularly for better health 🏃",
            "Eat a balanced diet with plenty of vegetables 🥗",
            "Take breaks during work to reduce stress 🧘",
            "Practice mindfulness and meditation 🌿",
            "Drink at least 8 glasses of water daily 💧",
        ]
        return {
            "cuisine": random.choice(cuisines),
            "restaurant": business_name,
            "offer": random.choice(["20% off", "free dessert", "buy one get one free", "complimentary drink", "special discount", "free delivery"]),
            "dish": random.choice(dishes),
            "gym": business_name,
            "program": random.choice(["HIIT", "Yoga", "CrossFit", "Strength Training", "Pilates", "Zumba", "Boxing"]),
            "discount": str(random.randint(10, 60)),
            "shop": business_name,
            "clinic": business_name,
            "price": str(random.randint(50, 500)),
            "tip": random.choice(tips),
            "business": business_name,
        }

    # ------------------------------------------------------------------
    def _format_for_platform(self, content: str, platform: str) -> str:
        if platform == "instagram":
            return content.replace(". ", ".\n\n")[:2200]
        if platform == "google_business":
            return content.replace("!", "! ")[:1500]
        if platform == "whatsapp":
            return f"Hello! 👋\n\n{content[:4096]}\n\nChat with us for more details!"
        if platform == "email":
            return content[:50000]
        return content[:63206]

    # ------------------------------------------------------------------
    def _optimize_for_engagement(self, content: str) -> str:
        emojis = ["🎉", "🔥", "✨", "💯", "🌟", "🚀", "💪", "🎯", "⭐", "💎", "🌈", "⚡"]
        if not any(e in content for e in emojis[:5]):
            content = f"{random.choice(emojis)} {content}"

        q_markers = ["?", "what", "how", "why", "when", "which", "who"]
        if not any(m in content.lower() for m in q_markers):
            content += random.choice([
                " What do you think? 💭",
                " Share your thoughts below! 💬",
                " Have you tried this? 🤔",
                " Tell us your experience! ⭐",
                " Do you agree? 💡",
            ])

        action_words = ["visit", "contact", "click", "call", "book", "join", "sign up", "register", "download"]
        if not any(w in content.lower() for w in action_words):
            content += random.choice([
                " Visit us today! 🚀",
                " Book your spot now! 📅",
                " Contact us for more! 📞",
                " Join the experience! 🌟",
                " Don't wait - act now! ⚡",
            ])
        return content


generator = ContentGenerator()
