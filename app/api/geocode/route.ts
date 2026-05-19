import { NextResponse } from "next/server";
import { geocodeAddress } from "@/lib/kakao";
import type { GeocodeResponse } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { address?: unknown };
    const address = typeof body.address === "string" ? body.address.trim() : "";

    if (!address) {
      return NextResponse.json<GeocodeResponse>(
        {
          success: false,
          error: "주소를 입력해주세요."
        },
        { status: 400 }
      );
    }

    const result = await geocodeAddress(address);
    if (!result) {
      return NextResponse.json<GeocodeResponse>(
        {
          success: false,
          error: "사업지 주소 좌표 변환 실패"
        },
        { status: 404 }
      );
    }

    return NextResponse.json<GeocodeResponse>({
      success: true,
      x: result.x,
      y: result.y,
      matchedAddress: result.matchedAddress
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "카카오 API 호출 실패";
    return NextResponse.json<GeocodeResponse>(
      {
        success: false,
        error: message.includes("카카오") ? message : "카카오 API 호출 실패",
        detail: message
      },
      { status: 500 }
    );
  }
}
