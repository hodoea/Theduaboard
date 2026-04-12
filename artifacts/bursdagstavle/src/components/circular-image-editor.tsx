import { useRef, useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";

export interface ImageTransform {
  x: number;
  y: number;
  scale: number;
}

interface CircularImageEditorProps {
  src: string;
  onConfirm: (blob: Blob) => void;
  onCancel: () => void;
  size?: number;
  maskType?: "circle" | "rectangle";
}

export function CircularImageEditor({
  src,
  onConfirm,
  onCancel,
  size = 256,
  maskType = "circle",
}: CircularImageEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [transform, setTransform] = useState<ImageTransform>({ x: 0, y: 0, scale: 1 });
  const [isExporting, setIsExporting] = useState(false);

  const dragState = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    lastDist: null as number | null,
  });

  const maskRadius = maskType === "circle" ? "50%" : "12px";

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
      setTransform({ x: 0, y: 0, scale: 1 });
    };
    img.src = src;
  }, [src]);

  const clamp = useCallback((t: ImageTransform): ImageTransform => {
    const img = imgRef.current;
    if (!img) return t;

    const naturalRatio = img.naturalWidth / img.naturalHeight;
    let renderedW: number;
    let renderedH: number;

    if (naturalRatio >= 1) {
      renderedH = size * t.scale;
      renderedW = renderedH * naturalRatio;
    } else {
      renderedW = size * t.scale;
      renderedH = renderedW / naturalRatio;
    }

    const maxX = (renderedW - size) / 2;
    const maxY = (renderedH - size) / 2;

    return {
      x: Math.min(maxX, Math.max(-maxX, t.x)),
      y: Math.min(maxY, Math.max(-maxY, t.y)),
      scale: t.scale,
    };
  }, [size]);

  const minScale = useCallback((): number => {
    const img = imgRef.current;
    if (!img) return 1;
    const naturalRatio = img.naturalWidth / img.naturalHeight;
    return naturalRatio >= 1 ? 1 : 1;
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
    setTransform(prev => clamp({ x: prev.x + dx, y: prev.y + dy, scale: prev.scale }));
  }, [clamp]);

  const onPointerUp = useCallback(() => {
    dragState.current.active = false;
  }, []);

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setTransform(prev => {
      const delta = -e.deltaY * 0.001;
      const newScale = Math.min(3, Math.max(minScale(), prev.scale + delta * prev.scale));
      return clamp({ x: prev.x, y: prev.y, scale: newScale });
    });
  }, [clamp, minScale]);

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
        const newScale = Math.min(3, Math.max(minScale(), prev.scale * scaleDelta));
        return clamp({ x: prev.x, y: prev.y, scale: newScale });
      });
    } else if (e.touches.length === 1) {
      const dx = e.touches[0].clientX - dragState.current.lastX;
      const dy = e.touches[0].clientY - dragState.current.lastY;
      dragState.current.lastX = e.touches[0].clientX;
      dragState.current.lastY = e.touches[0].clientY;
      setTransform(prev => clamp({ x: prev.x + dx, y: prev.y + dy, scale: prev.scale }));
    }
  }, [clamp, minScale]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (e.touches.length < 2) dragState.current.lastDist = null;
    if (e.touches.length === 1) {
      dragState.current.lastX = e.touches[0].clientX;
      dragState.current.lastY = e.touches[0].clientY;
    }
  }, []);

  const handleConfirm = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;

    setIsExporting(true);

    const outputSize = Math.min(size * 2, 1200);
    const canvas = document.createElement("canvas");
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) { setIsExporting(false); return; }

    const naturalRatio = img.naturalWidth / img.naturalHeight;
    let renderedW: number;
    let renderedH: number;
    if (naturalRatio >= 1) {
      renderedH = size * transform.scale;
      renderedW = renderedH * naturalRatio;
    } else {
      renderedW = size * transform.scale;
      renderedH = renderedW / naturalRatio;
    }

    const sf = img.naturalWidth / renderedW;
    const imgLeft = size / 2 + transform.x - renderedW / 2;
    const imgTop = size / 2 + transform.y - renderedH / 2;
    const srcX = -imgLeft * sf;
    const srcY = -imgTop * sf;
    const srcW = size * sf;
    const srcH = size * sf;

    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outputSize, outputSize);

    canvas.toBlob(
      (blob) => {
        setIsExporting(false);
        if (blob) onConfirm(blob);
      },
      "image/jpeg",
      0.85,
    );
  }, [transform, onConfirm, size]);

  const imgStyle: React.CSSProperties = {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: `translate(calc(-50% + ${transform.x}px), calc(-50% + ${transform.y}px)) scale(${transform.scale})`,
    transformOrigin: "center center",
    minWidth: "100%",
    minHeight: "100%",
    objectFit: "contain",
    userSelect: "none",
    pointerEvents: "none",
    willChange: "transform",
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div
        ref={containerRef}
        style={{
          position: "relative",
          width: size,
          height: size,
          cursor: "grab",
          touchAction: "none",
          flexShrink: 0,
        }}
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
          <>
            <img
              src={src}
              alt=""
              style={{ ...imgStyle, opacity: 0.25, borderRadius: maskRadius }}
              draggable={false}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: maskRadius,
                overflow: "hidden",
              }}
            >
              <img
                src={src}
                alt="Adjust"
                style={imgStyle}
                draggable={false}
              />
            </div>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: maskRadius,
                border: "3px dashed rgba(180,140,110,0.5)",
                pointerEvents: "none",
              }}
            />
          </>
        )}
      </div>

      <p className="text-sm italic font-serif text-muted-foreground text-center">
        Drag to reframe — pinch to zoom
      </p>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        <Button
          onClick={handleConfirm}
          disabled={isExporting || !imgLoaded}
          size="lg"
          className="w-full"
          style={{ background: "#C4896A", color: "#fff" }}
        >
          {isExporting ? "Processing…" : "Use this photo"}
        </Button>
        <Button
          onClick={onCancel}
          variant="ghost"
          size="lg"
          className="w-full text-muted-foreground"
        >
          Upload a different photo
        </Button>
      </div>
    </div>
  );
}
