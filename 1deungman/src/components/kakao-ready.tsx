"use client";
import { useEffect } from "react";
import { readyKakao } from "@/lib/share";
export function KakaoReady() { useEffect(readyKakao, []); return null; }
