import { K_B, R_DET, RESPONSIVITY, BB_POWER, ALPHA_1F, Q, GAIN, BURNOUT_VOLTAGE } from './constants';

// Caching state to avoid redundant calculations
let lastInputs: any = {};
let cachedResults: any = {
  spectrumData: new Float32Array(0),
  ivData: new Float32Array(0)
};

self.onmessage = (e) => {
  const { type, payload } = e.data;

  if (type === 'CALCULATE_ALL') {
    const p = payload;
    const results: any = {};
    
    // 1. Physics Constants
    const tempFactor = Math.exp(-(p.temp - 77) / 150);
    const vSat = 2.5;
    const darkCurrent = p.isBurnedOut ? 0 : (p.bias / (R_DET * (1 + p.bias / vSat))) * (p.temp / 77);
    const responsivityFactor = Math.tanh(p.bias / 1.0);
    const currentResponsivity = p.isBurnedOut ? 0 : RESPONSIVITY * tempFactor * responsivityFactor;
    const photoCurrent = p.isUncovered ? BB_POWER * currentResponsivity : 0;
    const totalCurrent = darkCurrent + photoCurrent;

    // Noise base calculations
    const sJohnson = (4 * K_B * p.temp) / R_DET;
    const s1fBase = ALPHA_1F * Math.pow(totalCurrent, 2);
    const sGRBase = 4 * Q * totalCurrent * GAIN;

    results.physics = { darkCurrent, photoCurrent, totalCurrent };

    // 2. Spectrum Data
    const specInputsChanged = 
      p.bias !== lastInputs.bias || p.temp !== lastInputs.temp || 
      p.isUncovered !== lastInputs.isUncovered || p.isChopperOn !== lastInputs.isChopperOn ||
      p.isGrounded !== lastInputs.isGrounded || p.chopperFreq !== lastInputs.chopperFreq ||
      p.isLogLog !== lastInputs.isLogLog || p.isBurnedOut !== lastInputs.isBurnedOut ||
      p.isPreampOn !== lastInputs.isPreampOn || p.preampGain !== lastInputs.preampGain;

    if (specInputsChanged || !cachedResults.spectrumData.length) {
      const points = p.isLogLog ? 100 : 150;
      const frequencies: number[] = [];
      for (let i = 0; i <= points; i++) {
        if (p.isLogLog) frequencies.push(Math.pow(10, (i / points) * 7));
        else frequencies.push((i / points) * 2000);
      }
      frequencies.push(60, 120);
      if (p.isChopperOn) frequencies.push(p.chopperFreq);

      const sortedFreqs = Array.from(new Set(frequencies))
        .filter(f => f >= (p.isLogLog ? 1 : 0) && f <= (p.isLogLog ? 10000000 : 2000))
        .sort((a, b) => a - b);

      const twoPiE6 = 2 * Math.PI * 1e-6;
      const toNV = R_DET * 1e9;
      const pickupFactor = p.isGrounded ? 1.0 : 1.25;
      const preampGain = p.isPreampOn ? p.preampGain : 1.0;

      const data = new Float32Array(sortedFreqs.length * 3);
      for (let i = 0; i < sortedFreqs.length; i++) {
        const f = sortedFreqs[i];
        const s1f = s1fBase / Math.pow(f + 0.01, 1.2);
        const sGR = sGRBase / (1 + Math.pow(f * twoPiE6, 2));
        const baseNoiseDensity = Math.sqrt(sJohnson + s1f + sGR);
        
        const grass = 1 + (Math.random() - 0.5) * 0.12;
        let totalNoiseDensity = baseNoiseDensity * grass * pickupFactor;
        let signal = 0;
        if (p.isUncovered && p.isChopperOn) {
          const dist = Math.abs(f - p.chopperFreq);
          const width = p.isLogLog ? p.chopperFreq * 0.01 : 2;
          if (dist < width * 5) signal = (photoCurrent * 0.5) * Math.exp(-Math.pow(dist / width, 2)) * grass;
        }
        let hum = 0;
        const humAttenuation = p.isGrounded ? 0 : 1.0;
        const width60 = p.isLogLog ? f * 0.01 : 2;
        if (Math.abs(f - 60) < width60 * 5) hum += (photoCurrent * 0.15 + 0.5e-7) * Math.exp(-Math.pow((f-60)/width60, 2)/2) * humAttenuation;
        const width120 = p.isLogLog ? f * 0.01 : 2;
        if (Math.abs(f - 120) < width120 * 5) hum += (photoCurrent * 0.05 + 0.2e-7) * Math.exp(-Math.pow((f-120)/width120, 2)/2) * humAttenuation;

        data[i * 3] = f;
        data[i * 3 + 1] = totalNoiseDensity * toNV * preampGain;
        data[i * 3 + 2] = (totalNoiseDensity + signal + hum) * toNV * preampGain;
      }
      cachedResults.spectrumData = data;
    }
    results.spectrumData = cachedResults.spectrumData;

    // 3. Scope Data
    if (!p.isBurnedOut) {
      const dt = 0.00005;
      const count = 150;
      let sumSq = 0;
      const whiteNoiseAmp = Math.sqrt((sJohnson + sGRBase) * 5e5);
      const omegaChopper = 2 * Math.PI * p.chopperFreq;
      const omegaHum = 2 * Math.PI * 60;
      const pickupFactor = p.isGrounded ? 1.0 : 1.25;
      const preampGain = p.isPreampOn ? p.preampGain : 1.0;

      const data = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) {
        const t = i * dt;
        const tTotal = t + p.time;
        
        let signalCurrent = 0;
        if (p.isUncovered && p.isChopperOn) {
          signalCurrent = photoCurrent * (Math.sin(omegaChopper * tTotal) > 0 ? 0.5 : -0.5);
        }
        
        const humAttenuation = p.isGrounded ? 0 : 1.0;
        const humCurrent = (photoCurrent * 0.15 + 0.5e-7) * Math.sin(omegaHum * tTotal) * humAttenuation;
        
        const noiseCurrent = (Math.random() - 0.5) * whiteNoiseAmp * 2;
        const totalACCurrent = signalCurrent + noiseCurrent * pickupFactor + humCurrent;
        const acVoltage = totalACCurrent * R_DET * preampGain;
        
        sumSq += acVoltage * acVoltage;
        data[i * 2] = t * 1000;
        data[i * 2 + 1] = acVoltage * 1e6;
      }
      results.scopeData = data;
      results.vRms = Math.sqrt(sumSq / count);
    } else {
      results.scopeData = new Float32Array(0);
      results.vRms = 0;
    }

    // 4. I-V Data
    const ivChanged = p.temp !== lastInputs.temp || p.isUncovered !== lastInputs.isUncovered || p.isBurnedOut !== lastInputs.isBurnedOut;
    if (ivChanged || !cachedResults.ivData?.length) {
      const data = new Float32Array(51 * 3);
      let idx = 0;
      for (let v = 0; v <= 5.01; v += 0.1) {
        if (v > BURNOUT_VOLTAGE) {
          data[idx * 3] = v;
          data[idx * 3 + 1] = -1;
          data[idx * 3 + 2] = -1;
        } else {
          const iDark = (v / (R_DET * (1 + v / 2.5))) * (p.temp / 77);
          const iPhoto = BB_POWER * RESPONSIVITY * tempFactor * Math.tanh(v / 1.0);
          data[idx * 3] = v;
          data[idx * 3 + 1] = (iDark + (p.isUncovered ? iPhoto : 0)) * 1000;
          data[idx * 3 + 2] = iPhoto * 1e6;
        }
        idx++;
      }
      cachedResults.ivData = data;
    }
    results.ivData = cachedResults.ivData;

    lastInputs = { ...p, totalCurrent };

    (self as any).postMessage({
      type: 'CALCULATION_RESULT',
      payload: results
    }, [results.spectrumData.buffer, results.scopeData.buffer, results.ivData.buffer].filter(b => b instanceof ArrayBuffer));
  }
};
