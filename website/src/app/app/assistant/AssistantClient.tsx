'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Loader2,
  Mic,
  Plus,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/botanicalData';
import { formatConfidencePercent, validateUploadFile } from '@/lib/session';
import type {
  AssistantMessageResponse,
  MediaUploadResponse,
  UserCropResponse,
} from '@/lib/types';

interface AssistantClientProps {
  crops: UserCropResponse[];
  initialCropId: string;
  initialPrompt: string;
  defaultLanguage: 'en' | 'hi';
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  imagePreview?: string;
  audioUrl?: string | null;
  transcript?: string | null;
  detectedCrop?: string | null;
  followUpQuestion?: string | null;
  confidence?: number | null;
}

const STARTER_PROMPTS = [
  'Why are my leaves turning yellow?',
  'Help me understand these leaf spots',
  'How should I care for this plant?',
  'What symptoms indicate fungal blight?',
] as const;

function formatClock(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AssistantClient({
  crops,
  initialCropId,
  initialPrompt,
  defaultLanguage,
}: AssistantClientProps) {
  const [selectedCropId, setSelectedCropId] = useState(initialCropId);
  const [language, setLanguage] = useState<'en' | 'hi'>(defaultLanguage);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);

  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [inputText, setInputText] = useState(initialPrompt);
  const [attachedImage, setAttachedImage] = useState<File | null>(null);
  const [attachedPreview, setAttachedPreview] = useState<string | null>(null);

  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [slowWakeup, setSlowWakeup] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (attachedPreview) URL.revokeObjectURL(attachedPreview);
    };
  }, [attachedPreview]);

  useEffect(() => {
    if (!recording) {
      setRecordingSeconds(0);
      return;
    }
    const interval = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [recording]);

  useEffect(() => {
    if (!sending) {
      setSlowWakeup(false);
      return;
    }
    const timer = setTimeout(() => setSlowWakeup(true), 5000);
    return () => clearTimeout(timer);
  }, [sending]);

  useEffect(() => {
    if (turns.length > 0) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [turns.length, sending]);

  const handleAttachImage = (file: File | null) => {
    setError(null);
    if (!file) {
      if (attachedPreview) URL.revokeObjectURL(attachedPreview);
      setAttachedImage(null);
      setAttachedPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    const check = validateUploadFile(file.type || 'image/jpeg', file.size, 'image');
    if (!check.valid) {
      setError(check.error || 'Please attach a JPEG, PNG, or WebP image (max 10 MB).');
      return;
    }
    if (attachedPreview) URL.revokeObjectURL(attachedPreview);
    setAttachedImage(file);
    setAttachedPreview(URL.createObjectURL(file));
  };

  const uploadMedia = async (file: Blob, filename: string, category: string): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file, filename);
    fd.append('category', category);
    const uploaded = await apiFetchJson<MediaUploadResponse>('/api/proxy/media/upload', {
      method: 'POST',
      formData: fd,
    });
    return uploaded.media_id;
  };

  const sendMessage = async (opts: { text?: string; audioBlob?: Blob }) => {
    const cleanText = (opts.text ?? inputText).trim();
    if (!cleanText && !attachedImage && !opts.audioBlob) {
      setError('Type a question, attach a plant photo, or record a voice message.');
      return;
    }

    setError(null);
    setSending(true);

    const fileToUpload = attachedImage;
    const previewSnapshot = attachedPreview || undefined;

    const userTurnId = `u-${Date.now()}`;
    setTurns((prev) => [
      ...prev,
      {
        id: userTurnId,
        role: 'user',
        text: cleanText || (opts.audioBlob ? 'Voice message' : 'Attached plant photo'),
        timestamp: formatClock(new Date()),
        imagePreview: previewSnapshot,
      },
    ]);

    setInputText('');
    setAttachedImage(null);
    setAttachedPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    try {
      const imageMediaIds: string[] = [];
      if (fileToUpload) {
        const mediaId = await uploadMedia(fileToUpload, fileToUpload.name, 'assistant_image');
        imageMediaIds.push(mediaId);
      }

      let audioMediaId: string | undefined;
      if (opts.audioBlob) {
        audioMediaId = await uploadMedia(opts.audioBlob, 'voice-query.webm', 'assistant_audio');
      }

      const response = await apiFetchJson<AssistantMessageResponse>('/api/proxy/assistant/message', {
        method: 'POST',
        body: {
          conversation_id: conversationId,
          input_mode: audioMediaId ? 'voice' : 'text',
          audio_media_id: audioMediaId,
          image_media_ids: imageMediaIds.length > 0 ? imageMediaIds : undefined,
          text: cleanText || undefined,
          language,
          crop_id: selectedCropId || undefined,
        },
      });

      if (response.conversation_id) {
        setConversationId(response.conversation_id);
      }

      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: response.reply_text,
          timestamp: formatClock(new Date()),
          audioUrl: response.audio_url,
          transcript: response.transcript,
          detectedCrop: response.detected_crop,
          followUpQuestion: response.follow_up_question,
          confidence: response.confidence,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reach the assistant right now. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceRecording = async () => {
    setError(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size > 0) {
          sendMessage({ audioBlob: blob });
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError('Microphone permission was denied or no recording device was found.');
    }
  };

  const handleNewChat = () => {
    setTurns([]);
    setConversationId(undefined);
    setError(null);
    setInputText('');
    handleAttachImage(null);
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!sending && !recording) {
        sendMessage({});
      }
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8.5rem)] max-w-[760px] flex-col">
      {/* Compact Document Header & Context Controls */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E8E3] pb-4">
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[#202B25]">
            Plant Assistant
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div>
            <label htmlFor="asst-crop" className="sr-only">
              Plant context
            </label>
            <select
              id="asst-crop"
              value={selectedCropId}
              onChange={(e) => setSelectedCropId(e.target.value)}
              className="h-9 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[13px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
            >
              <option value="">All plants (auto)</option>
              {crops.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {crop.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="asst-lang" className="sr-only">
              Language
            </label>
            <select
              id="asst-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value === 'hi' ? 'hi' : 'en')}
              className="h-9 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[13px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
            </select>
          </div>

          {turns.length > 0 && (
            <button
              type="button"
              onClick={handleNewChat}
              disabled={sending}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
              <span>New chat</span>
            </button>
          )}
        </div>
      </header>

      {/* Thread Body */}
      <div className="flex-1 py-6">
        {turns.length === 0 ? (
          <div className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-6">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[#202B25]">
              Plant Assistant
            </h2>
            <p className="mt-1 text-[14px] leading-6 text-[#747D76]">
              Ask about leaf symptoms, nutrient care, or growth stages. Attach a photo or select a saved plant for tailored context.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage({ text: prompt })}
                  disabled={sending}
                  className="rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43] disabled:opacity-60"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {turns.map((turn) => {
              const conf = formatConfidencePercent(turn.confidence);
              const isUser = turn.role === 'user';
              return (
                <article
                  key={turn.id}
                  className={`rounded-md border border-[#E5E8E3] px-4 py-3.5 ${
                    isUser ? 'bg-[#F1F4EF]' : 'bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-[12px] font-medium ${
                        isUser ? 'text-[#747D76]' : 'text-[#285B43]'
                      }`}
                    >
                      {isUser ? 'You' : 'Plant Assistant'}
                    </span>

                    <div className="flex items-center gap-2">
                      {!isUser && turn.detectedCrop && (
                        <span className="rounded border border-[#285B43]/15 bg-[#E9F0E9] px-1.5 py-0.5 text-[11px] font-medium text-[#285B43]">
                          {turn.detectedCrop}
                        </span>
                      )}
                      {!isUser && conf && (
                        <span className="rounded border border-[#E5E8E3] bg-[#F7F7F3] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[#747D76]">
                          {conf}
                        </span>
                      )}
                      <span className="text-[11px] font-medium tabular-nums text-[#747D76]">
                        {turn.timestamp}
                      </span>
                    </div>
                  </div>

                  {turn.imagePreview && (
                    <div className="mt-2.5">
                      <img
                        src={turn.imagePreview}
                        alt="Attached plant specimen"
                        className="aspect-[4/3] max-w-[220px] rounded border border-[#E5E8E3] bg-[#F7F7F3] object-cover"
                      />
                    </div>
                  )}

                  {turn.transcript && (
                    <p className="mt-2 text-[12px] italic text-[#747D76]">
                      Transcript: &ldquo;{turn.transcript}&rdquo;
                    </p>
                  )}

                  <p className="mt-2 whitespace-pre-wrap text-[14px] leading-6 text-[#202B25]">
                    {turn.text}
                  </p>

                  {turn.followUpQuestion && (
                    <div className="mt-3 border-t border-[#E5E8E3] pt-2.5">
                      <button
                        type="button"
                        onClick={() => setInputText(turn.followUpQuestion || '')}
                        className="text-left text-[13px] font-medium text-[#285B43] hover:underline"
                      >
                        Follow-up: {turn.followUpQuestion}
                      </button>
                    </div>
                  )}

                  {turn.audioUrl && (
                    <div className="mt-3 flex items-center gap-2 border-t border-[#E5E8E3] pt-2.5">
                      <Volume2 className="h-4 w-4 shrink-0 text-[#285B43]" strokeWidth={1.75} aria-hidden="true" />
                      <audio controls src={turn.audioUrl} className="h-8 max-w-full" />
                    </div>
                  )}
                </article>
              );
            })}

            {sending && (
              <div
                role="status"
                className="rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-4 py-3.5"
              >
                <div className="flex items-center gap-2 text-[13px] font-medium text-[#202B25]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#285B43]" strokeWidth={1.75} aria-hidden="true" />
                  <span>Analyzing your question...</span>
                </div>
                {slowWakeup && (
                  <p className="mt-1.5 text-[12px] text-[#747D76]">
                    Waiting for the Render backend to wake up from idle. Your message is still processing.
                  </p>
                )}
              </div>
            )}

            <div ref={threadEndRef} />
          </div>
        )}
      </div>

      {/* Error Notice */}
      {error && (
        <div
          role="alert"
          className="mb-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-800"
        >
          {error}
        </div>
      )}

      {/* Sticky Bottom Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage({});
        }}
        className="sticky bottom-14 z-20 rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-3 lg:bottom-4"
      >
        {attachedPreview && (
          <div className="mb-2.5 flex items-center gap-3 rounded-md border border-[#E5E8E3] bg-[#F7F7F3] p-2">
            <img
              src={attachedPreview}
              alt="Pending photo attachment"
              className="h-10 w-12 rounded border border-[#E5E8E3] object-cover"
            />
            <span className="flex-1 truncate text-[12px] font-medium text-[#202B25]">
              {attachedImage?.name}
            </span>
            <button
              type="button"
              onClick={() => handleAttachImage(null)}
              aria-label="Remove attached image"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#747D76] transition-colors duration-150 hover:bg-[#F1F4EF] hover:text-[#202B25]"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        <label htmlFor="assistant-message-input" className="sr-only">
          Message Plant Assistant
        </label>
        <textarea
          id="assistant-message-input"
          rows={2}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleComposerKeyDown}
          disabled={sending || recording}
          placeholder={
            recording
              ? `Recording voice message (${formatSeconds(recordingSeconds)}) — press Stop to send`
              : 'Ask about leaf symptoms, plant care, or attach a specimen photo...'
          }
          className="w-full resize-none bg-transparent px-1 py-1 text-[14px] leading-6 text-[#202B25] placeholder:text-[#747D76] focus:outline-none disabled:opacity-60"
        />

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#E5E8E3] pt-2.5">
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleAttachImage(e.target.files?.[0] ?? null)}
              className="sr-only"
              aria-label="Attach plant image"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending || recording}
              aria-label="Attach plant photo"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[12px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] disabled:opacity-50"
            >
              <ImagePlus className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">Photo</span>
            </button>

            <button
              type="button"
              onClick={toggleVoiceRecording}
              disabled={sending}
              aria-label={recording ? 'Stop voice recording' : 'Record voice message'}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium transition-colors duration-150 disabled:opacity-50 ${
                recording
                  ? 'border-red-300 bg-red-50 text-red-800'
                  : 'border-[#E5E8E3] bg-[#FFFFFF] text-[#202B25] hover:bg-[#F1F4EF]'
              }`}
            >
              {recording ? (
                <>
                  <Square className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span className="tabular-nums">Stop ({formatSeconds(recordingSeconds)})</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                  <span className="hidden sm:inline">Voice</span>
                </>
              )}
            </button>
          </div>

          <button
            type="submit"
            disabled={sending || recording || (!inputText.trim() && !attachedImage)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#285B43] px-3.5 text-[13px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {sending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
