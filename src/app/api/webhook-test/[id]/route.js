import { NextResponse } from 'next/server';
import { saveWebhookData } from '@/lib/webhookStore';

export async function POST(request, { params }) {
    const { id } = await params;

    try {
        const body = await request.json();
        const headers = {};
        request.headers.forEach((value, key) => {
            headers[key] = value;
        });

        const searchParams = {};
        const url = new URL(request.url);
        url.searchParams.forEach((value, key) => {
            searchParams[key] = value;
        });

        const webhookData = {
            body,
            headers,
            query: searchParams,
            timestamp: new Date().toISOString(),
            method: 'POST'
        };

        saveWebhookData(id, webhookData);

        return NextResponse.json({ success: true, message: "Webhook received" });
    } catch (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function GET(request, { params }) {
    const { id } = await params;

    const headers = {};
    request.headers.forEach((value, key) => {
        headers[key] = value;
    });

    const searchParams = {};
    const url = new URL(request.url);
    url.searchParams.forEach((value, key) => {
        searchParams[key] = value;
    });

    const webhookData = {
        body: {},
        headers,
        query: searchParams,
        timestamp: new Date().toISOString(),
        method: 'GET'
    };

    saveWebhookData(id, webhookData);

    return NextResponse.json({ success: true, message: "Webhook received" });
}
