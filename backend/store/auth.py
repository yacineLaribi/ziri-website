"""
Admin authentication for the API.

The storefront and the API are usually hosted on different origins, so the admin
dashboard authenticates with a signed bearer token rather than a session cookie.
A header is never attached automatically by the browser, so these endpoints are
not exposed to CSRF.
"""

from functools import wraps

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core import signing
from django.core.cache import cache
from django.http import JsonResponse
from django.utils.crypto import constant_time_compare

TOKEN_SALT = "ziri.admin.token"
TOKEN_MAX_AGE = 60 * 60 * 24 * 7  # 7 days


def issue_token(user) -> str:
    # The session auth hash changes with the password, which revokes old tokens.
    payload = {"uid": user.pk, "h": user.get_session_auth_hash()}
    return signing.dumps(payload, salt=TOKEN_SALT, compress=True)


def staff_from_request(request):
    """Return the staff user identified by the Authorization header, or None."""
    header = request.headers.get("Authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        return None
    try:
        payload = signing.loads(token, salt=TOKEN_SALT, max_age=TOKEN_MAX_AGE)
        user = get_user_model().objects.get(pk=payload["uid"], is_active=True, is_staff=True)
    except (signing.BadSignature, get_user_model().DoesNotExist, KeyError, TypeError):
        return None
    if not constant_time_compare(payload.get("h", ""), user.get_session_auth_hash()):
        return None
    return user


def unauthorized() -> JsonResponse:
    return JsonResponse({"error": "Sign in to continue"}, status=401)


def staff_required(view):
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        user = staff_from_request(request)
        if user is None:
            return unauthorized()
        request.staff = user
        return view(request, *args, **kwargs)

    return wrapper


def client_ip(request) -> str:
    """
    The caller's address.

    Behind a reverse proxy REMOTE_ADDR is the proxy, so every customer would share
    one rate limit. DJANGO_TRUSTED_PROXIES says how many proxies sit in front; only
    the X-Forwarded-For entry they appended is believed, as clients can forge the rest.
    """
    hops = settings.TRUSTED_PROXIES
    if hops:
        chain = [p.strip() for p in request.META.get("HTTP_X_FORWARDED_FOR", "").split(",") if p.strip()]
        if len(chain) >= hops:
            return chain[-hops]
    return request.META.get("REMOTE_ADDR", "")


def rate_limited(request, scope: str, limit: int, window: int) -> bool:
    """Count a hit for this client and report whether it is over the limit."""
    key = f"rl:{scope}:{client_ip(request)}"
    cache.add(key, 0, window)
    try:
        return cache.incr(key) > limit
    except ValueError:  # expired between add and incr
        cache.add(key, 1, window)
        return False
