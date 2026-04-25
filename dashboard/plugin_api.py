# ~/.hermes/plugins/simple-chat/dashboard/plugin_api.py
"""
Simple backend proxy for the chat plugin.
Forwards messages to Hermes API server and returns responses.
"""
import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import httpx

router = APIRouter()

class ChatMessage(BaseModel):
    message: str
    conversation_id: str | None = None  # Optional: maintain conversation continuity


@router.post("/chat")
async def proxy_chat(body: ChatMessage):
    """
    Proxy a user message to Hermes API server and return the response.
    Uses the API_SERVER_KEY from Hermes environment.
    """
    # Get API server key from Hermes environment
    api_key = os.getenv("API_SERVER_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="API_SERVER_KEY not configured. Set API_SERVER_KEY in ~/.hermes/.env"
        )

    # Build messages array (support conversation continuity)
    messages = [{"role": "user", "content": body.message}]

    # If continuing a conversation, we'd need to fetch history here
    # For now, stateless — each message is independent
    # Could upgrade to use /v1/responses with conversation param later

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                "http://127.0.0.1:8642/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": "hermes-agent",
                    "messages": messages,
                    "stream": False
                }
            )

        if resp.status_code != 200:
            raise HTTPException(
                status_code=resp.status_code,
                detail=f"API server error: {resp.text[:200]}"
            )

        data = resp.json()
        reply = data["choices"][0]["message"]["content"]

        return {
            "reply": reply,
            "finish_reason": data["choices"][0].get("finish_reason", "stop"),
            "session_id": data.get("id")
        }

    except httpx.ConnectError:
        raise HTTPException(
            status_code=503,
            detail="Cannot connect to Hermes API server. Make sure 'hermes gateway' is running."
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
