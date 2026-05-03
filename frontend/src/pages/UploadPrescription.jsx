import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadPrescriptionImage, savePrescriptionEntities } from '../api/ocrService.js';

const parseRawTextEntities = (rawText) => {
  const lines = rawText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line) => {
    const dosageMatch = line.match(/(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|tabs?|tablets?|capsules?))/i);
    const frequencyMatch = line.match(/(1[-:\/]0[-:\/]1|1-0-1|after food|before food|once daily|twice daily|three times daily|bid|tid|qd|od)/i);
    let medicineName = line;

    if (dosageMatch) {
      medicineName = medicineName.replace(dosageMatch[0], '');
    }
    if (frequencyMatch) {
      medicineName = medicineName.replace(frequencyMatch[0], '');
    }

    return {
      medicineName: medicineName.trim(),
      dosage: dosageMatch?.[0]?.trim() || '',
      frequency: frequencyMatch?.[0]?.trim() || '',
      notes: '',
    };
  });
};

const UploadPrescription = () => {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('');
  const [extractedMedicines, setExtractedMedicines] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const navigate = useNavigate();

  const handleFileChange = (event) => {
    setFile(event.target.files?.[0] || null);
    setStatus('');
    setExtractedMedicines([]);
  };

  const handleUpload = async () => {
    if (!file) {
      setStatus('Please choose a prescription image first.');
      return;
    }

    setIsUploading(true);
    setStatus('Uploading prescription and extracting text...');

    try {
      const result = await uploadPrescriptionImage(file);
      const medicines = result?.medicines || result?.entities;

      if (Array.isArray(medicines) && medicines.length) {
        setExtractedMedicines(medicines);
        setStatus('Extraction complete. Review the results before saving.');
      } else if (typeof result?.text === 'string') {
        setExtractedMedicines(parseRawTextEntities(result.text));
        setStatus('Extraction complete. Review the parsed medications.');
      } else {
        setExtractedMedicines(parseRawTextEntities(result?.rawText || ''));
        setStatus('No structured extraction returned, parsed raw text for preview.');
      }
    } catch (error) {
      setStatus('Extraction failed. Please try again or verify the API endpoint.');
      console.error(error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFieldChange = (index, field, value) => {
    setExtractedMedicines((current) => {
      const next = [...current];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleSave = async () => {
    if (!extractedMedicines.length) {
      setStatus('No medicines available to save.');
      return;
    }

    setIsSaving(true);
    setStatus('Saving extracted prescription...');

    try {
      await savePrescriptionEntities(extractedMedicines);
      setStatus('Medicines saved successfully.');
      navigate('/dashboard');
    } catch (error) {
      setStatus('Save failed. Please try again later.');
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="page-container">
      <header>
        <h1>Upload Prescription</h1>
      </header>

      <section className="upload-panel">
        <label className="file-upload-label">
          Prescription image
          <input type="file" accept="image/*" onChange={handleFileChange} />
        </label>

        <div className="button-row">
          <button type="button" onClick={handleUpload} disabled={isUploading}>
            {isUploading ? 'Extracting...' : 'Upload & Extract'}
          </button>
          <button type="button" onClick={() => setExtractedMedicines([])} disabled={!extractedMedicines.length || isUploading}>
            Clear
          </button>
        </div>

        {status && <p className="status-message">{status}</p>}
      </section>

      {extractedMedicines.length > 0 && (
        <section className="results-panel">
          <h2>Extracted Medicines</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Dosage</th>
                  <th>Frequency</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {extractedMedicines.map((item, index) => (
                  <tr key={index}>
                    <td>
                      <input
                        type="text"
                        value={item.medicineName || ''}
                        onChange={(event) => handleFieldChange(index, 'medicineName', event.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={item.dosage || ''}
                        onChange={(event) => handleFieldChange(index, 'dosage', event.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={item.frequency || ''}
                        onChange={(event) => handleFieldChange(index, 'frequency', event.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={item.notes || ''}
                        onChange={(event) => handleFieldChange(index, 'notes', event.target.value)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="button-row">
            <button type="button" onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Medicines'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export default UploadPrescription;
