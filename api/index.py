"""Vercel Python serverless entry point for the CyberShield Flask API.

Vercel routes every /api/* request here (see ../vercel.json rewrites).
The real application lives in ../backend/app -- this file only puts the
backend folder on sys.path and exposes the Flask WSGI app as ``app``,
which is what Vercel's Python runtime looks for.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app import create_app  # noqa: E402

app = create_app()
