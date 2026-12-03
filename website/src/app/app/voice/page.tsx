'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Square, Volume2 } from 'lucide-react';
import { apiFetchAudioBlob, apiFetchJson, ApiError } from '@/lib/botanicalData';
import type { UserCropResponse, VoiceQueryResponse, VoiceTranscribeResponse } from '@/lib/types';

export default function VoiceAssistantPage() {
  const [crops, setCrops] = useState<UserCropResponse[]>([]);
  const [selectedCropId, setSelectedCropId] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [textQuery, setTextQuery] = useState('');

  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [transcript, setTranscript] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string | null>(null);
  const [detectedCrop, setDetectedCrop] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    apiFetchJson<UserCropResponse[]>('/api/proxy/crops')
      .then((list) => setCrops(Array.isArray(list) ? list : []))
      .catch(() => setCrops([]));
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => undefined);
      if (audioUrl && audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const stopWaveform = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#c5d1c8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height / 2);
        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();
      }
    }
  };

  useEffect(() => {
    stopWaveform();
  }, []);

  const drawLiveWaveform = (stream: MediaStream) => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx || !canvasRef.current) return;
    const audioCtx = new AudioCtx();
    audioCtxRef.current = audioCtx;
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      analyser.getByteTimeDomainData(data);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#2d7a56';
      ctx.beginPath();
      const sliceWidth = canvas.width / data.length;
      let x = 0;
      for (let i = 0; i < data.length; i++) {
        const v = data[i] / 128.0;
        const y = (v * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
      rafRef.current = requestAnimationFrame(render);
    };
    render();
  };

  const applyAudioBase64 = (base64?: string | null) => {
    if (audioUrl && audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
    if (!base64) {
      setAudioUrl(null);
      return;
    }
    setAudioUrl(`data:audio/mpeg;base64,${base64}`);
  };

  const submitVoiceQuery = async (audioBlob?: Blob, fallbackText?: string) => {
    setError(null);
    setProcessing(true);
    try {
      // Optional standalone transcription preview when audio is recorded
      if (audioBlob) {
        const sttForm = new FormData();
        sttForm.append('audio', audioBlob, 'recording.webm');
        const sttRes = await apiFetchJson<VoiceTranscribeResponse>('/api/proxy/voice/transcribe', {
          method: 'POST',
          formData: sttForm,
        }).catch(() => null);
        if (sttRes?.transcript) {
          setTranscript(sttRes.transcript);
        }
      }

      const fd = new FormData();
      if (audioBlob) fd.append('audio', audioBlob, 'recording.webm');
      if (fallbackText?.trim()) fd.append('query_text', fallbackText.trim());
      fd.append('language', language);
      if (selectedCropId) fd.append('crop_id', selectedCropId);
      fd.append('return_audio', 'false');

      const result = await apiFetchJson<VoiceQueryResponse>('/api/proxy/voice/query', {
        method: 'POST',
        formData: fd,
      });

      setTranscript(result.transcript || fallbackText || null);
      setReplyText(result.reply_text);
      setDetectedCrop(result.detected_crop || null);
      applyAudioBase64(result.audio_base64);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Voice query failed. Please retry.');
    } finally {
      setProcessing(false);
    }
  };

  const toggleRecording = async () => {
    setError(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      stopWaveform();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone capture is not supported in this browser environment.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      drawLiveWaveform(stream);
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size > 0) {
          submitVoiceQuery(blob);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError('Unable to access microphone. Check browser permissions or use text-to-speech query below.');
    }
  };

  const handleSynthesizeReplay = async () => {
    if (!replyText) return;
    setSynthesizing(true);
    setError(null);
    try {
      const blob = await apiFetchAudioBlob('/api/proxy/voice/tts', {
        text: replyText,
        language,
      });
      if (audioUrl && audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
      setAudioUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Audio synthesis failed.');
    } finally {
      setSynthesizing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#182b2a]/[0.08] pb-6">
        <div>
          <p className="text-[13px] font-medium text-[#2d7a56]">
            /v1/voice/transcribe · /v1/voice/query · /v1/voice/tts
          </p>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-[#182b2a]">
            Voice field guide
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select crop context"
            value={selectedCropId}
            onChange={(e) => setSelectedCropId(e.target.value)}
            className="min-h-[40px] rounded-xl border border-[#182b2a]/14 bg-white px-3 text-[13.5px]"
          >
            <option value="">Auto-detect crop</option>
            {crops.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Select voice language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'en' | 'hi')}
            className="min-h-[40px] rounded-xl border border-[#182b2a]/14 bg-white px-3 text-[13.5px]"
          >
            <option value="en">English (en)</option>
            <option value="hi">Hindi (hi)</option>
          </select>
        </div>
      </div>

      {/* Recording & Live Acoustic Waveform Stage */}
      <section className="rounded-[24px] border border-[#182b2a]/[0.08] bg-white p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <button
            type="button"
            onClick={toggleRecording}
            disabled={processing}
            aria-label={recording ? 'Stop recording voice query' : 'Start recording voice query'}
            className={`inline-flex h-20 w-20 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2d7a56] ${
              recording
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-[#2d7a56] text-white hover:bg-[#236244]'
            } disabled:opacity-60`}
          >
            {processing ? (
              <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
            ) : recording ? (
              <Square className="h-7 w-7" aria-hidden="true" />
            ) : (
              <Mic className="h-7 w-7" aria-hidden="true" />
            )}
          </button>

          <p className="mt-4 text-[15px] font-semibold text-[#182b2a]" aria-live="polite">
            {processing
              ? 'Transcribing and generating agronomy response...'
              : recording
                ? 'Listening — press stop when finished speaking'
                : 'Press microphone to record a spoken crop question'}
          </p>

          <canvas
            ref={canvasRef}
            width={560}
            height={72}
            aria-label="Live microphone audio waveform"
            className="mt-5 h-[72px] w-full max-w-[560px] rounded-xl bg-[#f5f4ee]"
          />
        </div>

        {/* Accessible keyboard/text query fallback connected to /v1/voice/query */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!textQuery.trim()) return;
            submitVoiceQuery(undefined, textQuery);
          }}
          className="mt-7 border-t border-[#182b2a]/8 pt-6"
        >
          <label htmlFor="voice-text-query" className="block text-[13px] font-medium text-[#2c3f3b]">
            Or send a typed voice query (synthesizes spoken reply via /v1/voice/query)
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              id="voice-text-query"
              type="text"
              value={textQuery}
              onChange={(e) => setTextQuery(e.target.value)}
              placeholder="e.g., My tomato leaves have brown concentric spots — what should I check?"
              className="min-h-[46px] flex-1 rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={processing || !textQuery.trim()}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-full bg-[#182b2a] px-6 text-[14px] font-medium text-white hover:bg-[#274341] disabled:opacity-50"
            >
              Ask voice guide
            </button>
          </div>
        </form>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-900/15 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-900">
          {error}
        </div>
      )}

      {/* Transcription & Spoken Response Output */}
      {(transcript || replyText) && (
        <section className="space-y-5 rounded-[22px] border border-[#182b2a]/[0.08] bg-white p-6">
          {transcript && (
            <div>
              <p className="text-[12.5px] font-medium text-[#60726d]">Transcription</p>
              <p className="mt-1 text-[15px] text-[#182b2a]">&ldquo;{transcript}&rdquo;</p>
            </div>
          )}

          {replyText && (
            <div className="border-t border-[#182b2a]/8 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[12.5px] font-medium text-[#2d7a56]">
                  Voice advisory response
                  {detectedCrop ? ` · Detected crop: ${detectedCrop}` : ''}
                </p>
                <button
                  type="button"
                  disabled={synthesizing}
                  onClick={handleSynthesizeReplay}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#182b2a]/14 px-3.5 text-[12.5px] font-medium text-[#182b2a] hover:bg-[#f5f4ee]"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{synthesizing ? 'Synthesizing...' : 'Regenerate audio (TTS)'}</span>
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-[15px] leading-[1.68] text-[#2c3f3b]">
                {replyText}
              </p>

              {audioUrl && (
                <div className="mt-4">
                  <audio controls src={audioUrl} className="w-full" />
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
