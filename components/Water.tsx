"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { FRAGMENT, VERTEX, MAX_DROPS } from "@/lib/waterShader";

/** Make the water ripple at a viewport position. */
export function dropAt(x: number, y: number, strength = 1) {
  window.dispatchEvent(new CustomEvent("water:drop", { detail: { x, y, strength } }));
}

/**
 * Fixed WebGL water behind every page except the map. On the landing page the
 * water column gets deeper with the document, and any `[data-water-line]` text
 * is drawn into the scene so the surface refracts it. The real heading stays in
 * the DOM (transparent) and is what shows if WebGL2 is missing.
 */
export default function Water() {
  const path = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hidden = path === "/map";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || hidden) return;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;
    const program = buildProgram(gl);
    if (!program) return;

    const root = document.documentElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const u = (name: string) => gl.getUniformLocation(program, name);
    const loc = {
      res: u("uRes"), scale: u("uScale"), time: u("uTime"), scroll: u("uScroll"),
      doc: u("uDoc"), deep: u("uDeep"), drops: u("uDrops"), text: u("uText"), hasText: u("uHasText"),
    };

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);

    const texture = gl.createTexture();
    const ink = document.createElement("canvas");
    const drops = new Float32Array(MAX_DROPS * 4).fill(-1000);
    let nextDrop = 0;
    let quality = Math.min(window.devicePixelRatio || 1, 1.5);
    let hasText = 0;
    let frame = 0;
    let slow = 0;
    let last = 0;
    let disposed = false;
    let docHeight = 1;
    // Start mid-cycle so the first frame already looks like settled water.
    const start = performance.now() - 20000;
    const now = () => (performance.now() - start) / 1000;

    function drawText() {
      const lines = document.querySelectorAll<HTMLElement>("[data-water-line]");
      const ctx = ink.getContext("2d");
      hasText = 0;
      if (!lines.length || !ctx || !gl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ink.width = Math.round(window.innerWidth * dpr);
      ink.height = Math.round(window.innerHeight * dpr);
      ctx.scale(dpr, dpr);
      ctx.fillStyle = "#fff";
      lines.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        if (style.letterSpacing !== "normal") ctx.letterSpacing = style.letterSpacing;
        ctx.wordSpacing = style.wordSpacing;
        const m = ctx.measureText(el.textContent ?? "");
        const box = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
        ctx.fillText(el.textContent ?? "", rect.left, rect.top + window.scrollY + (rect.height - box) / 2 + m.fontBoundingBoxAscent);
      });
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      hasText = 1;
      root.classList.add("water-text");
    }

    function resize() {
      canvas!.width = Math.max(1, Math.round(window.innerWidth * quality));
      canvas!.height = Math.max(1, Math.round(window.innerHeight * quality));
      docHeight = document.documentElement.scrollHeight;
      gl!.viewport(0, 0, canvas!.width, canvas!.height);
    }

    function render() {
      if (!gl) return;
      gl.uniform2f(loc.res, window.innerWidth, window.innerHeight);
      gl.uniform1f(loc.scale, canvas!.height / window.innerHeight);
      gl.uniform1f(loc.time, still.matches ? 20 : now());
      gl.uniform1f(loc.scroll, window.scrollY);
      gl.uniform1f(loc.doc, docHeight);
      gl.uniform1f(loc.deep, path === "/" ? 1 : 0);
      gl.uniform4fv(loc.drops, drops);
      gl.uniform1i(loc.text, 0);
      gl.uniform1f(loc.hasText, hasText);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function loop(t: number) {
      if (disposed) return;
      // Step the resolution down if the GPU can't keep up.
      const dt = t - last;
      last = t;
      slow = dt > 26 && dt < 400 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 25 && quality > 0.4) {
        quality = Math.max(0.4, quality * 0.7);
        slow = 0;
        resize();
      }
      render();
      frame = requestAnimationFrame(loop);
    }

    function addDrop(x: number, y: number, strength: number) {
      if (still.matches) return;
      drops.set([x, y + window.scrollY, now(), strength], nextDrop * 4);
      nextDrop = (nextDrop + 1) % MAX_DROPS;
    }

    let px = 0, py = 0, travelled = 0;
    const onMove = (e: PointerEvent) => {
      travelled += Math.hypot(e.clientX - px, e.clientY - py);
      px = e.clientX; py = e.clientY;
      if (travelled > 110) { travelled = 0; addDrop(px, py, 0.4); }
    };
    const onDown = (e: PointerEvent) => addDrop(e.clientX, e.clientY, 1);
    const onDrop = (e: Event) => {
      const { x, y, strength } = (e as CustomEvent).detail;
      addDrop(x, y, strength);
    };
    const refresh = () => { resize(); drawText(); if (still.matches) render(); };
    const onScroll = () => { if (still.matches) render(); };
    const play = () => {
      cancelAnimationFrame(frame);
      if (still.matches) render(); else frame = requestAnimationFrame(loop);
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frame);
      root.classList.remove("water-text");
      canvas.style.visibility = "hidden";
    };

    refresh();
    document.fonts.ready.then(() => { if (!disposed) refresh(); });
    play();

    const grow = new ResizeObserver(() => { docHeight = document.documentElement.scrollHeight; onScroll(); });
    grow.observe(document.body);
    window.addEventListener("resize", refresh);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("water:drop", onDrop);
    canvas.addEventListener("webglcontextlost", onLost);
    still.addEventListener("change", play);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      grow.disconnect();
      window.removeEventListener("resize", refresh);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("water:drop", onDrop);
      canvas.removeEventListener("webglcontextlost", onLost);
      still.removeEventListener("change", play);
      root.classList.remove("water-text");
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [path, hidden]);

  if (hidden) return null;
  return <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 z-0 h-full w-full" />;
}

function buildProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error("Water shader:", gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}
