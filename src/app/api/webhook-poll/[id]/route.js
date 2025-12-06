import { NextResponse } from 'next/server';
import { getWebhookData } from '@/lib/webhookStore';

export async function GET(request, { params }) {
    const { id } = await params;

    const data = getWebhookData(id);

    if (data) {
        return NextResponse.json({ success: true, data });
    } else {
        return NextResponse.json({ success: false, message: "No data found" }, { status: 404 });
    }
}
