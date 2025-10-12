import { NextRequest, NextResponse } from 'next/server';
import { ElevenLabsService } from '../../../lib/elevenlabs-service';

export async function GET(request: NextRequest) {
  try {
    const elevenLabs = new ElevenLabsService();
    
    // Test connection first
    const isConnected = await elevenLabs.testConnection();
    if (!isConnected) {
      return NextResponse.json(
        { error: 'ElevenLabs API connection failed. Please check your API key.' },
        { status: 400 }
      );
    }

    const voices = await elevenLabs.getVoices();
    const professionalVoiceId = await elevenLabs.getProfessionalVoice();

    return NextResponse.json({
      success: true,
      voices: voices.map(voice => ({
        id: voice.voice_id,
        name: voice.name,
        category: voice.category,
        recommended: voice.voice_id === professionalVoiceId
      })),
      recommendedVoice: professionalVoiceId,
      totalVoices: voices.length
    });

  } catch (error) {
    console.error('Error fetching ElevenLabs voices:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch voices', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}