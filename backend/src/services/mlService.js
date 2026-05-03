import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pythonScript = path.join(__dirname, '../../../ml/src/predict.py');
const shapScript = path.join(__dirname, '../../../ml/src/shap_explainer.py');
const retrainScript = path.join(__dirname, '../../../ml/src/retrain.py');

const runPythonScript = (scriptPath, payload = null, args = []) => {
  return new Promise((resolve, reject) => {
    const pythonPath = process.env.PYTHON_PATH || 'python';
    const scriptArgs = [scriptPath, ...args];
    const python = spawn(pythonPath, scriptArgs, { stdio: ['pipe', 'pipe', 'pipe'] });

    let stdout = '';
    let stderr = '';

    python.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    python.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    python.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(`Python process exited with code ${code}: ${stderr}`));
      }

      try {
        const parsed = JSON.parse(stdout);
        resolve(parsed);
      } catch (error) {
        reject(new Error(`Failed to parse Python output: ${error.message}\nOutput: ${stdout}`));
      }
    });

    if (payload !== null) {
      python.stdin.write(JSON.stringify(payload));
    }
    python.stdin.end();
  });
};

export const predictRiskWithModel = (payload) => runPythonScript(pythonScript, payload, ['--json']);
export const explainRiskWithModel = (payload) => runPythonScript(shapScript, payload, ['--json']);
export const retrainModel = (payload) => runPythonScript(retrainScript, payload, payload ? ['--json'] : []);
