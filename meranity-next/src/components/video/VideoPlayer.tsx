"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { Slider } from "@/components/ui/slider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Volume1,
  Settings,
  PictureInPicture2,
  SkipBack,
  SkipForward,
  Maximize,
  Minimize,
  Maximize2,
  Minimize2,
  Loader2,
} from "lucide-react";

interface VideoPlayerProps {
  url: string;
  poster?: string;
  isTheaterMode?: boolean;
  onTheaterModeToggle?: () => void;
  className?: string;
}

export function VideoPlayer({
  url,
  poster,
  isTheaterMode = false,
  onTheaterModeToggle,
  className = "",
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [played, setPlayed] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);

  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const playbackRates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  // Auto-hide controls
  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  }, [isPlaying]);

  // Video event handlers
  const handleTimeUpdate = () => {
    if (videoRef.current && !seeking) {
      const current = videoRef.current.currentTime;
      const total = videoRef.current.duration;
      if (total > 0) {
        setPlayed(current / total);
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setIsReady(true);
    }
  };

  const handleProgress = () => {
    if (videoRef.current) {
      const buffered = videoRef.current.buffered;
      if (buffered.length > 0) {
        const loadedEnd = buffered.end(buffered.length - 1);
        const total = videoRef.current.duration;
        if (total > 0) {
          setLoaded(loadedEnd / total);
        }
      }
    }
  };

  const handleSeekChange = (value: number[]) => {
    setPlayed(value[0]);
  };

  const handleSeekMouseDown = () => {
    setSeeking(true);
  };

  const handleSeekMouseUp = (value: number[]) => {
    setSeeking(false);
    if (videoRef.current) {
      videoRef.current.currentTime = value[0] * duration;
    }
  };

  const handleVolumeChange = (value: number[]) => {
    setVolume(value[0]);
    setIsMuted(value[0] === 0);
    if (videoRef.current) {
      videoRef.current.volume = value[0];
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipBackward = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
    }
  };

  const skipForward = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10);
    }
  };

  const changePlaybackRate = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;

    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.error("Fullscreen error:", err);
    }
  };

  const togglePiP = async () => {
    try {
      if (videoRef.current) {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else {
          await videoRef.current.requestPictureInPicture();
        }
      }
    } catch (err) {
      console.error("PiP error:", err);
    }
  };

  // Format time helper
  const formatTime = (seconds: number): string => {
    if (isNaN(seconds)) return "0:00";
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "m":
          e.preventDefault();
          toggleMute();
          break;
        case "f":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "arrowleft":
        case "j":
          e.preventDefault();
          skipBackward();
          break;
        case "arrowright":
        case "l":
          e.preventDefault();
          skipForward();
          break;
        case "arrowup":
          e.preventDefault();
          setVolume((v) => {
            const newVol = Math.min(1, v + 0.1);
            if (videoRef.current) videoRef.current.volume = newVol;
            return newVol;
          });
          break;
        case "arrowdown":
          e.preventDefault();
          setVolume((v) => {
            const newVol = Math.max(0, v - 0.1);
            if (videoRef.current) videoRef.current.volume = newVol;
            return newVol;
          });
          break;
        case "t":
          e.preventDefault();
          onTheaterModeToggle?.();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, isMuted, onTheaterModeToggle]);

  // Set initial volume
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
    }
  }, []);

  // Get volume icon
  const VolumeIcon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div
      ref={containerRef}
      className={`relative bg-black overflow-hidden group ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      {/* Native HTML5 Video */}
      <video
        ref={videoRef}
        src={url}
        poster={poster}
        className="w-full h-full object-contain"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onProgress={handleProgress}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onEnded={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        playsInline
      />

      {/* Click to play/pause overlay */}
      <div
        className="absolute inset-0 cursor-pointer"
        onClick={togglePlay}
      />

      {/* Buffering indicator */}
      {isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <Loader2 className="h-12 w-12 animate-spin text-white" />
        </div>
      )}

      {/* Center play button (when paused) */}
      {!isPlaying && isReady && !isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center">
          <button
            onClick={togglePlay}
            className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/90 hover:bg-white flex items-center justify-center transition-transform hover:scale-110"
          >
            <Play className="h-8 w-8 md:h-10 md:w-10 text-black ml-1" fill="currentColor" />
          </button>
        </div>
      )}

      {/* Controls overlay */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent transition-opacity duration-300 ${
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Progress bar */}
        <div className="px-4 pt-8 pb-2">
          <div className="group/progress relative">
            {/* Loaded progress (buffer) */}
            <div
              className="absolute h-1 bg-white/30 rounded-full"
              style={{ width: `${loaded * 100}%` }}
            />
            {/* Seek slider */}
            <Slider
              value={[played]}
              max={1}
              step={0.001}
              onValueChange={handleSeekChange}
              onPointerDown={handleSeekMouseDown}
              onPointerUp={() => handleSeekMouseUp([played])}
              className="cursor-pointer [&>span:first-child]:h-1 [&>span:first-child]:bg-white/30 [&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-white [&>span:first-child>span]:bg-red-500 hover:[&>span:first-child]:h-1.5 hover:[&_[role=slider]]:h-4 hover:[&_[role=slider]]:w-4 transition-all"
            />
          </div>
        </div>

        {/* Controls bar */}
        <div className="flex items-center gap-1 md:gap-2 px-2 md:px-4 pb-2 md:pb-3">
          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            className="p-1.5 md:p-2 hover:bg-white/20 rounded-full transition-colors"
            title={isPlaying ? "Pause (K)" : "Play (K)"}
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 md:h-6 md:w-6 text-white" fill="currentColor" />
            ) : (
              <Play className="h-5 w-5 md:h-6 md:w-6 text-white" fill="currentColor" />
            )}
          </button>

          {/* Skip backward */}
          <button
            onClick={skipBackward}
            className="p-1.5 md:p-2 hover:bg-white/20 rounded-full transition-colors hidden sm:block"
            title="Rewind 10s (J)"
          >
            <SkipBack className="h-4 w-4 md:h-5 md:w-5 text-white" />
          </button>

          {/* Skip forward */}
          <button
            onClick={skipForward}
            className="p-1.5 md:p-2 hover:bg-white/20 rounded-full transition-colors hidden sm:block"
            title="Forward 10s (L)"
          >
            <SkipForward className="h-4 w-4 md:h-5 md:w-5 text-white" />
          </button>

          {/* Volume */}
          <div className="flex items-center gap-1 group/volume">
            <button
              onClick={toggleMute}
              className="p-1.5 md:p-2 hover:bg-white/20 rounded-full transition-colors"
              title={isMuted ? "Unmute (M)" : "Mute (M)"}
            >
              <VolumeIcon className="h-4 w-4 md:h-5 md:w-5 text-white" />
            </button>
            <div className="w-0 overflow-hidden group-hover/volume:w-16 md:group-hover/volume:w-20 transition-all duration-200">
              <Slider
                value={[isMuted ? 0 : volume]}
                max={1}
                step={0.01}
                onValueChange={handleVolumeChange}
                className="cursor-pointer [&>span:first-child]:h-1 [&>span:first-child]:bg-white/30 [&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-white [&>span:first-child>span]:bg-white"
              />
            </div>
          </div>

          {/* Time */}
          <div className="text-white text-xs md:text-sm ml-1 md:ml-2 tabular-nums">
            {formatTime(played * duration)} / {formatTime(duration)}
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Playback speed */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="p-1.5 md:p-2 hover:bg-white/20 rounded-full transition-colors hidden sm:flex items-center gap-1"
                title="Playback speed"
              >
                <Settings className="h-4 w-4 md:h-5 md:w-5 text-white" />
                {playbackRate !== 1 && (
                  <span className="text-white text-xs">{playbackRate}x</span>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[100px]">
              {playbackRates.map((rate) => (
                <DropdownMenuItem
                  key={rate}
                  onClick={() => changePlaybackRate(rate)}
                  className={playbackRate === rate ? "bg-muted" : ""}
                >
                  {rate === 1 ? "Normal" : `${rate}x`}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Picture in Picture */}
          <button
            onClick={togglePiP}
            className="p-1.5 md:p-2 hover:bg-white/20 rounded-full transition-colors hidden md:block"
            title="Picture in Picture"
          >
            <PictureInPicture2 className="h-4 w-4 md:h-5 md:w-5 text-white" />
          </button>

          {/* Theater mode */}
          {onTheaterModeToggle && (
            <button
              onClick={onTheaterModeToggle}
              className="p-1.5 md:p-2 hover:bg-white/20 rounded-full transition-colors hidden md:block"
              title={isTheaterMode ? "Exit Theater (T)" : "Theater Mode (T)"}
            >
              {isTheaterMode ? (
                <Minimize2 className="h-4 w-4 md:h-5 md:w-5 text-white" />
              ) : (
                <Maximize2 className="h-4 w-4 md:h-5 md:w-5 text-white" />
              )}
            </button>
          )}

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="p-1.5 md:p-2 hover:bg-white/20 rounded-full transition-colors"
            title={isFullscreen ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
          >
            {isFullscreen ? (
              <Minimize className="h-4 w-4 md:h-5 md:w-5 text-white" />
            ) : (
              <Maximize className="h-4 w-4 md:h-5 md:w-5 text-white" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
