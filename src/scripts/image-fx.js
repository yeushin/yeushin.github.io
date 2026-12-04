// <piix-image-fx> 的轻量实现：把图片重绘成 LED 点阵。
// 说明：Piixpal 0.4.0 尚未发布 image-fx 元素，这里保持相同的标签与属性写法，
// 以便之后官方版本支持时可以直接替换。

const PALETTES = {
  lime: [198, 244, 50],
  blue: [127, 157, 255],
  violet: [179, 136, 255],
  cyan: [126, 242, 255],
  amber: [255, 210, 63],
  white: [232, 232, 234],
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

class PiixImageFx extends HTMLElement {
  static get observedAttributes() {
    return ['src', 'palette', 'effect'];
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          width: 100%;
          height: 100%;
          opacity: 0;
          transition: opacity 0.9s ease;
        }
        :host(.is-ready) {
          opacity: 1;
        }
        canvas {
          display: block;
          width: 100%;
          height: 100%;
        }
      </style>
      <canvas></canvas>
    `;
    this.canvas = this.shadowRoot.querySelector('canvas');
    this._resizeTimer = 0;
    this._raf = 0;
  }

  connectedCallback() {
    this._observer = new ResizeObserver(() => {
      clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(() => this._render(), 140);
    });
    this._observer.observe(this);
    this._render();
  }

  disconnectedCallback() {
    this._observer?.disconnect();
    cancelAnimationFrame(this._raf);
    clearTimeout(this._resizeTimer);
  }

  attributeChangedCallback() {
    if (this.isConnected) this._render();
  }

  async _render() {
    const src = this.getAttribute('src');
    const width = this.clientWidth;
    const height = this.clientHeight;
    if (!src || width < 80 || height < 80) return;

    if (!this._image || this._image.src !== new URL(src, location.href).href) {
      this._image = await this._load(src);
    }
    if (!this._image) return;

    const cols = clamp(Math.round(width / 9), 36, 96);
    const rows = Math.max(1, Math.round((cols * height) / width));

    // 先缩小采样，得到每个点阵单元的亮度
    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    sampleCtx.drawImage(this._image, 0, 0, cols, rows);
    const { data } = sampleCtx.getImageData(0, 0, cols, rows);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);

    const ctx = this.canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const palette = PALETTES[this.getAttribute('palette')] || PALETTES.lime;
    const [r, g, b] = palette;
    const cell = width / cols;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    const duration = 900;

    const draw = (now) => {
      ctx.clearRect(0, 0, width, height);

      let finished = true;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const index = (y * cols + x) * 4;
          const lum = (data[index] * 0.2126 + data[index + 1] * 0.7152 + data[index + 2] * 0.0722) / 255;
          if (lum < 0.045) continue;

          // 从左下往右上的对角渐显，让点阵像被逐颗点亮
          const delay = ((x / cols) * 0.55 + (1 - y / rows) * 0.45) * 420;
          const progress = reduced ? 1 : clamp((now - start - delay) / 480, 0, 1);
          if (progress < 1) finished = false;

          const ease = 1 - (1 - progress) ** 3;
          const alpha = clamp(lum * 1.7, 0, 1) * ease;
          if (alpha <= 0.01) continue;

          const cx = (x + 0.5) * cell;
          const cy = (y + 0.5) * cell;

          // 外圈柔光
          ctx.globalAlpha = alpha * 0.18;
          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.46, 0, Math.PI * 2);
          ctx.fill();

          // 中心亮点
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(cx, cy, cell * (0.16 + lum * 0.16), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      this.classList.add('is-ready');

      if (!finished) this._raf = requestAnimationFrame(draw);
    };

    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(draw);
  }

  _load(src) {
    return new Promise((resolve) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }
}

if (!customElements.get('piix-image-fx')) {
  customElements.define('piix-image-fx', PiixImageFx);
}
