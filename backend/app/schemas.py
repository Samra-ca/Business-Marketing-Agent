"""
Pydantic request/response models.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class CampaignBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    type: str = "promotional"
    platform: str = "facebook"
    business_type: str = "restaurant"
    content: str = ""
    status: str = "draft"
    schedule_time: Optional[str] = None
    media_urls: List[str] = Field(default_factory=list)
    metadata: Dict[str, Any] = Field(default_factory=dict)


class CampaignCreate(CampaignBase):
    pass


class CampaignUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    platform: Optional[str] = None
    business_type: Optional[str] = None
    content: Optional[str] = None
    status: Optional[str] = None
    schedule_time: Optional[str] = None
    media_urls: Optional[List[str]] = None
    metadata: Optional[Dict[str, Any]] = None
    engagement: Optional[Dict[str, Any]] = None


class Campaign(CampaignBase):
    id: str
    created_at: str = ""
    published_at: Optional[str] = None
    engagement: Dict[str, Any] = Field(default_factory=dict)


class PostCreate(BaseModel):
    platform: str = "instagram"
    content: Optional[str] = None
    campaign_type: str = "promotional"
    business_type: str = "restaurant"
    media_urls: List[str] = Field(default_factory=list)
    schedule_time: Optional[str] = None
    hashtags: str = ""
    campaign_id: Optional[str] = None


class Post(PostCreate):
    id: str
    status: str
    created_at: str
    published_at: Optional[str] = None
    engagement: Dict[str, Any] = Field(default_factory=dict)


class EmailCampaignCreate(BaseModel):
    subject: str = ""
    campaign_type: str = "promotional"
    business_type: str = "restaurant"
    content: Optional[str] = None
    recipients: List[str] = Field(default_factory=list)
    schedule_time: Optional[str] = None


class WhatsAppCampaignCreate(BaseModel):
    phone: str = ""
    campaign_type: str = "promotional"
    business_type: str = "restaurant"
    message: Optional[str] = None
    schedule_time: Optional[str] = None


class GooglePostCreate(BaseModel):
    business_type: str = "restaurant"
    campaign_type: str = "promotional"
    content: Optional[str] = None
    location: str = ""
    media_urls: List[str] = Field(default_factory=list)
    schedule_time: Optional[str] = None


class ContentRequest(BaseModel):
    business_type: str = "restaurant"
    platform: str = "facebook"
    campaign_type: str = "promotional"
    custom_prompt: Optional[str] = None


class SettingsUpdate(BaseModel):
    business_name: Optional[str] = None
    business_type: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None
    description: Optional[str] = None
    notification_preferences: Optional[Dict[str, Any]] = None
    branding: Optional[Dict[str, Any]] = None
    analytics_preferences: Optional[Dict[str, Any]] = None
    platforms: Optional[Dict[str, Any]] = None
    appearance: Optional[Dict[str, Any]] = None
    ai: Optional[Dict[str, Any]] = None
    logo: Optional[str] = None
