import { useRef, useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";

interface ImageCropEditorProps {
  src: string;
  onConfirm: (blob: Blob) => void;
  shape?: "circle" | "square";
  outputWidth?: number;
  outputHeight?: number;
  containerClassName?: string;
}

interface Transform {
  x: number;
  y: number;
  scale: number;
}

export function ImageCropEditor({
  src,
  onConfirm,
  shape = "circle",
  outputWidth = 600,
  outputHeight = 600,
  containerClassName = "",
}: ImageCropEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, scale: 1 });
  const [imgLoaded, setImgLoaded] = useState(false);

  const dragState = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    lastDist: null as number | null,
  });

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
      setTransform({ x: 0, y: 0, scale: 1 });
    };
    img.src = src;
  }, [src]);

  const clampTransform = useCallback((t: Transform): Transform => {
    const container = containerRef.current;
    const img = imgRef.current;
    if (!container || !img) return t;

    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const naturalRatio = img.naturalWidth / img.naturalHeight;

    let renderedW: number;
    let renderedH: number;
    if (naturalRatio >= cw / ch) {
      renderedW = cw * t.scale;
      renderedH = renderedW / naturalRatio;
    } else {
      renderedH = ch * t.scale;
      renderedW = renderedH * naturalRatio;
    }

    const minX = -(renderedW - cw) / 2;
    const maxX = (renderedW - cw) / 2;
    const minY = -(renderedH - ch) / 2;
    const maxY = (renderedH - ch) / 2;

    return {
      x: Math.min(maxX, Math.max(minX, t.x)),
      y: Math.min(maxY, Math.max(minY, t.y)),
      scale: t.scale,
    };
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    e.preventDefault();
    dragState.current.active = true;
    dragState.current.lastX = e.clientX;
    dragState.current.lastY = e.clientY;
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragState.current.active || e.pointerType === "touch") return;
    e.preventDefault();
    const dx = e.clientX - dragState.current.lastX;
    const dy = e.clientY - dragState.current.lastY;
    dragState.current.lastX = e.clientX;
    dragState.current.lastY = e.clientY;
    setTransform(prev => clampTransform({ x: prev.x + dx, y: prev.y + dy, scale: prev.scale }));
  }, [clampTransform]);

  const onPointerUp = useCallback(() => {
    dragState.current.active = false;
  }, []);

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setTransform(prev => {
      const delta = -e.deltaY * 0.001;
      const newScale = Math.min(5, Math.max(1, prev.scale + delta * prev.scale));
      return clampTransform({ x: prev.x, y: prev.y, scale: newScale });
    });
  }, [clampTransform]);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      dragState.current.lastDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    } else {
      dragState.current.lastDist = null;
      dragState.current.lastX = e.touches[0].clientX;
      dragState.current.lastY = e.touches[0].clientY;
    }
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const prevDist = dragState.current.lastDist ?? dist;
      const scaleDelta = dist / prevDist;
      dragState.current.lastDist = dist;
      setTransform(prev => {
        const newScale = Math.min(5, Math.max(1, prev.scale * scaleDelta));
        return clampTransform({ x: prev.x, y: prev.y, scale: newScale });
      });
    } else if (e.touches.length === 1) {
      const dx = e.touches[0].clientX - dragState.current.lastX;
      const dy = e.touches[0].clientY - dragState.current.lastY;
      dragState.current.lastX = e.touches[0].clientX;
      dragState.current.lastY = e.touches[0].clientY;
      setTransform(prev => clampTransform({ x: prev.x + dx, y: prev.y + dy, scale: prev.scale }));
    }
  }, [clampTransform]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (e.touches.length < 2) dragState.current.lastDist = null;
    if (e.touches.length === 1) {
      dragState.current.lastX = e.touches[0].clientX;
      dragState.current.lastY = e.touches[0].clientY;
    }
  }, []);

  const handleConfirm = useCallback(() => {
    const container = containerRef.current;
    const img = imgRef.current;
    if (!container || !img) return;

    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const naturalRatio = img.naturalWidth / img.naturalHeight;

    let renderedW: number;
    let renderedH: number;
    if (naturalRatio >= cw / ch) {
      renderedW = cw * transform.scale;
      renderedH = renderedW / naturalRatio;
    } else {
      renderedH = ch * transform.scale;
      renderedW = renderedH * naturalRatio;
    }

    const imgLeft = (cw - renderedW) / 2 + transform.x;
    const imgTop = (ch - renderedH) / 2 + transform.y;

    const scaleX = img.naturalWidth / renderedW;
    const scaleY = img.naturalHeight / renderedH;

    const srcX = -imgLeft * scaleX;
    const srcY = -imgTop * scaleY;
    const srcW = cw * scaleX;
    const srcH = ch * scaleY;

    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const ctx = canvas.getContext("2d")!;

    if (shape === "circle") {
      ctx.beginPath();
      ctx.arc(outputWidth / 2, outputHeight / 2, Math.min(outputWidth, outputHeight) / 2, 0, Math.PI * 2);
      ctx.clip();
    }

    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outputWidth, outputHeight);

    canvas.toBlob(blob => {
      if (blob) onConfirm(blob);
    }, "image/jpeg", 0.92);
  }, [transform, onConfirm, outputWidth, outputHeight, shape]);

  const imgStyle: React.CSSProperties = {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: `translate(calc(-50% + ${transform.x}px), calc(-50% + ${transform.y}px)) scale(${transform.scale})`,
    transformOrigin: "center center",
    minWidth: "100%",
    minHeight: "100%",
    maxWidth: "none",
    objectFit: "contain",
    userSelect: "none",
    pointerEvents: "none",
    willChange: "transform",
    touchAction: "none",
  };

  return (
    <>
      <div
        ref={containerRef}
        className={`relative overflow-hidden cursor-grab active:cursor-grabbing ${containerClassName}`}
        style={{ touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {imgLoaded && (
          <img
            src={src}
            alt="Edit"
            style={imgStyle}
            draggable={false}
          />
        )}
      </div>
      <p className="text-center text-muted-foreground italic text-sm mt-3">
        Dra og zoom for å justere bildet.
      </p>
      <div className="flex justify-center mt-4">
        <Button onClick={handleConfirm} size="lg" className="min-w-[200px]">
          Bruk dette bildet
        </Button>
      </div>
    </>
  );
}
