import { enhancePrompt } from "./promptEnhancer";
import { generateFallbackImage } from "./fallbackGenerator";

export type ExecutionMode = 'local' | 'cloud' | 'auto';

export interface EngineConfig {
  resolution: string;
  style: string;
  mode?: ExecutionMode;
  seed?: number;
}

export interface EngineState {
  status: 'idle' | 'loading_model' | 'generating' | 'success' | 'error';
  progress: number; // 0 to 100
  message: string;
  isFallback?: boolean;
  activeMode?: 'local_webgpu' | 'cloud_diffusion' | 'procedural';
  deviceInfo?: string;
}

export type EngineCallback = (state: EngineState, imageUrl?: string) => void;

// Global WebGPU error safeguard against unhandled [Device] is lost / mapAsync rejections
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = typeof reason === 'string' ? reason : reason?.message || '';
    if (
      msg.includes('[Device] is lost') ||
      msg.includes('Device is lost') ||
      msg.includes('mapAsync') ||
      msg.includes('GPUBuffer') ||
      msg.includes('WebGPU')
    ) {
      console.warn('[Engine WebGPU Safeguard] Intercepted asynchronous GPU device loss event:', msg);
      event.preventDefault();
    }
  });
}

class LocalInferenceEngine {
  private isModelLoaded = false;
  private sdInstance: any = null;
  private isDeviceLost = false;
  private cachedAdapterInfo: any = null;

  public reset() {
    console.log("[Engine] Resetting local inference engine instance and GPU state...");
    if (this.sdInstance) {
      try {
        if (typeof this.sdInstance.dispose === 'function') {
          this.sdInstance.dispose();
        }
      } catch (e) {
        console.warn("[Engine] Error during sdInstance disposal:", e);
      }
      this.sdInstance = null;
    }
    this.isModelLoaded = false;
    this.isDeviceLost = false;
  }

  async checkHardwareCapability(): Promise<{ summary: string; adapterName: string; hasWebGPU: boolean }> {
    if (typeof window === 'undefined' || !(navigator as any).gpu) {
      console.log("[Engine] WebGPU not supported: navigator.gpu is undefined.");
      return {
        summary: "WebGPU Unsupported (Cloud / Neural Active)",
        adapterName: "No WebGPU Hardware Detected",
        hasWebGPU: false
      };
    }
    try {
      console.log("[Engine] Checking hardware capability: calling navigator.gpu.requestAdapter()...");
      const adapter = await (navigator as any).gpu.requestAdapter({
        powerPreference: "high-performance"
      });
      if (!adapter) {
        return {
          summary: "No WebGPU Adapter Available",
          adapterName: "Generic Virtual Display",
          hasWebGPU: false
        };
      }

      let name = "WebGPU Accelerated Device";
      if (adapter.requestAdapterInfo) {
        try {
          const info = await adapter.requestAdapterInfo();
          if (info && (info.description || info.vendor || info.architecture)) {
            name = info.description || `${info.vendor} ${info.architecture}`.trim();
          }
        } catch {
          // ignore
        }
      } else if (adapter.info) {
        name = adapter.info.description || `${adapter.info.vendor} ${adapter.info.architecture}`.trim();
      }

      this.cachedAdapterInfo = name;
      return {
        summary: `WebGPU Acceleration Active (${name})`,
        adapterName: name,
        hasWebGPU: true
      };
    } catch (err) {
      console.error("[Engine] Error during hardware capability check:", err);
      return {
        summary: "Standard GPU (Cloud / Neural Active)",
        adapterName: "Generic Device",
        hasWebGPU: false
      };
    }
  }

  private async loadTVMAndScripts(): Promise<void> {
    if (typeof window === 'undefined') return;

    if (!(window as any).EmccWASI) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://websd.mlc.ai/dist/tvmjs_runtime.wasi.js';
        s.onload = () => resolve();
        s.onerror = (e) => reject(e);
        document.head.appendChild(s);
      });
    }

    if (!(window as any).tvmjs) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://websd.mlc.ai/dist/tvmjs.bundle.js';
        s.onload = () => resolve();
        s.onerror = (e) => reject(e);
        document.head.appendChild(s);
      });
    }

    const tvmjs = (window as any).tvmjs;
    if (tvmjs) {
      // Patch detectGPUDevice with adaptive limits
      tvmjs.detectGPUDevice = async function () {
        if (typeof navigator !== 'undefined' && (navigator as any).gpu) {
          const adapter = await (navigator as any).gpu.requestAdapter({
            powerPreference: 'high-performance',
          });
          if (!adapter) {
            throw new Error('Cannot find WebGPU adapter');
          }
          const adapterInfo = adapter.requestAdapterInfo
            ? await adapter.requestAdapterInfo()
            : adapter.info || { vendor: 'GPU', description: 'WebGPU Device' };

          const requiredLimits: any = {};
          if (adapter.limits) {
            if (adapter.limits.maxBufferSize) requiredLimits.maxBufferSize = adapter.limits.maxBufferSize;
            if (adapter.limits.maxStorageBufferBindingSize)
              requiredLimits.maxStorageBufferBindingSize = adapter.limits.maxStorageBufferBindingSize;
            if (adapter.limits.maxComputeWorkgroupStorageSize)
              requiredLimits.maxComputeWorkgroupStorageSize = adapter.limits.maxComputeWorkgroupStorageSize;
          }

          const device = await adapter.requestDevice({ requiredLimits });
          return {
            adapter,
            adapterInfo,
            device,
          };
        }
        return undefined;
      };

      // Patch asyncLoadWebGPUPipelines for compatibility
      if (tvmjs.Instance && tvmjs.Instance.prototype && !tvmjs.Instance.prototype.asyncLoadWebGPUPipelines) {
        tvmjs.Instance.prototype.asyncLoadWebGPUPipelines = async function () {
          return true;
        };
      }
    }
  }

  async generateImage(
    prompt: string,
    config: EngineConfig,
    onProgress: EngineCallback
  ): Promise<string> {
    const mode = config.mode || 'auto';
    const enhanced = enhancePrompt(prompt, config.style);
    console.log(`[Engine] Generating image (Mode: ${mode}) with prompt:`, enhanced);

    // If user explicitly chose Cloud mode, run direct cloud diffusion
    if (mode === 'cloud') {
      onProgress({
        status: 'generating',
        progress: 15,
        message: 'Initializing Cloud Neural Diffusion Pipeline...',
        activeMode: 'cloud_diffusion',
      });
      return await generateFallbackImage(enhanced, config, onProgress);
    }

    // Try Local In-Browser WebGPU Inference
    const hasWebGPU = typeof navigator !== 'undefined' && !!(navigator as any).gpu && !this.isDeviceLost;

    if (hasWebGPU) {
      try {
        console.log("[Engine Local WebGPU] Initializing on-device TVM WebAssembly & WebGPU shaders...");
        onProgress({
          status: 'loading_model',
          progress: 10,
          message: 'Loading In-Browser TVM WASM Runtime & WebGPU Shaders...',
          activeMode: 'local_webgpu',
        });

        await this.loadTVMAndScripts();

        const mlc = await import('./stable_diffusion.js');
        const StableDiffusionInstance = mlc.StableDiffusionInstance;

        if (!this.sdInstance) {
          // Setup DOM hooks for StableDiffusionInstance
          let canvas = document.getElementById('canvas') as HTMLCanvasElement;
          if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.id = 'canvas';
            canvas.width = 512;
            canvas.height = 512;
            canvas.style.position = 'absolute';
            canvas.style.top = '-9999px';
            document.body.appendChild(canvas);
          }

          const missingIds = ['inputPrompt', 'negativePrompt', 'schedulerId', 'log', 'gpu-tracker-label', 'progress-tracker-label', 'progress-tracker-progress', 'vaeCycle'];
          missingIds.forEach((id) => {
            if (!document.getElementById(id)) {
              const el = document.createElement(id === 'schedulerId' ? 'select' : 'input');
              el.id = id;
              (el as any).type = 'hidden';
              if (id === 'vaeCycle') (el as any).value = '-1';
              if (id === 'schedulerId') {
                const opt = document.createElement('option');
                opt.value = '1';
                el.appendChild(opt);
              }
              document.body.appendChild(el);
            }
          });

          this.sdInstance = new StableDiffusionInstance();
          this.sdInstance.model = 'Stable-Diffusion-1.5';

          this.sdInstance.logger = (message: string) => {
            console.log('[Local WebGPU]', message);
            if (message.includes('Fetching') || message.includes('Loading') || message.includes('loading')) {
              onProgress({
                status: 'loading_model',
                progress: 35,
                message: `Downloading On-Device Weights Shards: ${message.slice(0, 45)}...`,
                activeMode: 'local_webgpu',
              });
            } else if (message.includes('compil') || message.includes('Shader') || message.includes('WASM')) {
              onProgress({
                status: 'loading_model',
                progress: 45,
                message: 'Compiling WebGPU Compute Shaders on Local GPU...',
                activeMode: 'local_webgpu',
              });
            } else if (message.includes('Generating') || message.includes('step') || message.includes('Step')) {
              onProgress({
                status: 'generating',
                progress: 65,
                message: `Local WebGPU Denoising: ${message}`,
                activeMode: 'local_webgpu',
              });
            }
          };

          onProgress({
            status: 'loading_model',
            progress: 20,
            message: 'Allocating WebGPU Buffers & Loading Model Shards into VRAM...',
            activeMode: 'local_webgpu',
          });

          await this.sdInstance.asyncInit();
          this.isModelLoaded = true;
        }

        let promptInput = document.getElementById('inputPrompt') as HTMLInputElement;
        if (promptInput) promptInput.value = enhanced;

        let negPromptInput = document.getElementById('negativePrompt') as HTMLInputElement;
        if (negPromptInput) negPromptInput.value = '';

        let schedulerInput = document.getElementById('schedulerId') as HTMLSelectElement;
        if (schedulerInput) schedulerInput.value = '1';

        let canvas = document.getElementById('canvas') as HTMLCanvasElement;

        onProgress({
          status: 'generating',
          progress: 50,
          message: 'Executing On-Device WebGPU Latent Diffusion Steps...',
          activeMode: 'local_webgpu',
        });

        await this.sdInstance.generate();

        await new Promise((r) => requestAnimationFrame(r));
        await new Promise((r) => setTimeout(r, 60));

        const canvas2d = document.createElement('canvas');
        canvas2d.width = canvas.width;
        canvas2d.height = canvas.height;
        const ctx2d = canvas2d.getContext('2d');
        if (ctx2d) {
          ctx2d.drawImage(canvas, 0, 0);
          onProgress({
            status: 'success',
            progress: 100,
            message: 'Local On-Device WebGPU Inference Complete (100% Client-Side)',
            activeMode: 'local_webgpu',
          });
          return canvas2d.toDataURL('image/png');
        }
      } catch (localGpuErr: any) {
        console.warn('[Engine] Local WebGPU execution encountered memory/driver constraints:', localGpuErr?.message || localGpuErr);
        this.isDeviceLost = true;
        this.reset();

        if (mode === 'local') {
          // In strict local mode, report the error or switch to local canvas
          throw new Error(`Local WebGPU inference error: ${localGpuErr?.message || 'Device out of memory'}`);
        }
      }
    }

    // Auto / Fallback generation
    console.log('[Engine] Running Adaptive Generative Engine...');
    onProgress({
      status: 'generating',
      progress: 20,
      message: 'Running Neural Diffusion Synthesis Pipeline...',
      activeMode: 'cloud_diffusion',
    });

    return await generateFallbackImage(enhanced, config, onProgress);
  }
}

export const engine = new LocalInferenceEngine();
