import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import fs from 'fs';
import path from 'path';

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category: string;
}

export class ElevenLabsService {
  private client: ElevenLabsClient;

  constructor(apiKey?: string) {
    const key = apiKey || process.env.ELEVENLABS_API_KEY || '';
    if (!key) {
      throw new Error('ElevenLabs API key is required');
    }
    
    this.client = new ElevenLabsClient({
      apiKey: key
    });
  }

  async getVoices(): Promise<ElevenLabsVoice[]> {
    try {
      const response = await this.client.voices.getAll();
      return response.voices?.map(voice => ({
        voice_id: voice.voiceId || '',
        name: voice.name || '',
        category: voice.category || 'general'
      })) || [];
    } catch (error) {
      console.error('Error fetching voices:', error);
      return [];
    }
  }

  async generateAudio(
    text: string,
    voiceId: string = 'EXAVITQu4vr4xnSDxMaL', // Default voice (Bella)
    options: {
      stability?: number;
      similarity_boost?: number;
      style?: number;
      use_speaker_boost?: boolean;
    } = {}
  ): Promise<Buffer> {
    const {
      stability = 0.5,
      similarity_boost = 0.75,
      style = 0.0,
      use_speaker_boost = true
    } = options;

    try {
      const audio = await this.client.textToSpeech.convert(voiceId, {
        text,
        modelId: 'eleven_multilingual_v2',
        outputFormat: 'mp3_44100_128',
        voiceSettings: {
          stability,
          similarityBoost: similarity_boost,
          style,
          useSpeakerBoost: use_speaker_boost
        }
      });

      // Convert the audio stream to Buffer
      const chunks: Uint8Array[] = [];
      const reader = audio.getReader();
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }

      // Combine all chunks into a single buffer
      const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
      const result = new Uint8Array(totalLength);
      let offset = 0;
      
      for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
      }

      return Buffer.from(result);
    } catch (error) {
      console.error('Error generating audio:', error);
      throw error;
    }
  }

  async generateAudioForSlides(
    scripts: Array<{ slideNumber: number; script: string }>,
    outputDir: string,
    voiceId?: string
  ): Promise<Array<{ slideNumber: number; audioPath: string; size: number }>> {
    const results = [];
    console.log(`🎵 Starting audio generation for ${scripts.length} slides...`);

    for (const { slideNumber, script } of scripts) {
      try {
        console.log(`🎤 Generating audio for slide ${slideNumber}/${scripts.length}...`);
        console.log(`📝 Script preview: "${script.substring(0, 100)}..."`);
        
        const audioBuffer = await this.generateAudio(script, voiceId);
        const paddedNumber = slideNumber.toString().padStart(2, '0');
        const audioPath = path.join(outputDir, `slide_audio${paddedNumber}.mp3`);
        
        // Ensure directory exists
        const dir = path.dirname(audioPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        
        fs.writeFileSync(audioPath, audioBuffer);
        
        // Verify file was written
        if (fs.existsSync(audioPath)) {
          const stats = fs.statSync(audioPath);
          console.log(`✅ Audio file created: ${audioPath} (${stats.size} bytes)`);
          
          results.push({
            slideNumber,
            audioPath: `slide_audio${paddedNumber}.mp3`,
            size: audioBuffer.length
          });
        } else {
          console.error(`❌ Failed to write audio file: ${audioPath}`);
          results.push({
            slideNumber,
            audioPath: '',
            size: 0
          });
        }
        
        // Delay to respect ElevenLabs rate limits
        console.log(`⏳ Waiting 1 second before next generation...`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`❌ Error generating audio for slide ${slideNumber}:`, error);
        // Continue with other slides even if one fails
        results.push({
          slideNumber,
          audioPath: '',
          size: 0
        });
      }
    }

    const successCount = results.filter(r => r.audioPath !== '').length;
    console.log(`🎵 Audio generation complete: ${successCount}/${scripts.length} successful`);
    
    return results;
  }

  async testConnection(): Promise<boolean> {
    try {
      const voices = await this.getVoices();
      return voices.length > 0;
    } catch {
      return false;
    }
  }

  // Get recommended voice for professional presentations
  async getProfessionalVoice(): Promise<string> {
    try {
      const voices = await this.getVoices();
      
      // Look for professional-sounding voices
      const professionalVoices = voices.filter(voice => 
        voice.name.toLowerCase().includes('bella') ||
        voice.name.toLowerCase().includes('rachel') ||
        voice.name.toLowerCase().includes('sarah') ||
        voice.category === 'professional'
      );

      if (professionalVoices.length > 0) {
        return professionalVoices[0].voice_id;
      }

      // Fallback to first available voice
      return voices.length > 0 ? voices[0].voice_id : 'EXAVITQu4vr4xnSDxMaL';
    } catch {
      // Default voice ID if API call fails
      return 'EXAVITQu4vr4xnSDxMaL';
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}