import { useState } from 'react';
import { getComplaintEvidence } from '../api/policeApi';

const Proof = ({ complaintId }) => {
  const [proofLinks, setProofLinks] = useState([]);
  const [isProofPopupVisible, setIsProofPopupVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const fetchProofLinks = async () => {
    setIsLoading(true);
    try {
      const data = await getComplaintEvidence(complaintId);
      setProofLinks(Array.isArray(data) ? data : []);
      setIsProofPopupVisible(true);
    } catch (err) {
      console.error('Error fetching proof links:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const closeProofPopup = () => {
    setIsProofPopupVisible(false);
    setProofLinks([]);
  };

  const renderFileItem = (file, index) => {
    const extension = (file.link || '').split('.').pop()?.toLowerCase() || '';
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(extension);
    const isVideo = ['mp4', 'webm', 'ogg', 'mov', 'mkv'].includes(extension);
    const type = isImage ? 'Image File' : isVideo ? 'Video File' : extension === 'pdf' ? 'PDF File' : ['doc', 'docx'].includes(extension) ? 'Word File' : `${extension.toUpperCase()} File`;

    return (
      <div key={index} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-950">
        {isImage ? (
          <img
            src={file.link}
            alt={`Proof ${index + 1}`}
            className="h-40 w-full rounded-3xl object-cover"
            onClick={() => window.open(file.link, '_blank')}
          />
        ) : (
          <a
            href={file.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-slate-900 underline dark:text-slate-100"
          >
            {type}
          </a>
        )}
      </div>
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={fetchProofLinks}
        className="rounded-3xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
      >
        {isLoading ? 'Loading...' : 'Download Proof'}
      </button>

      {isProofPopupVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-4xl overflow-hidden rounded-[28px] bg-white p-6 shadow-2xl dark:bg-slate-950">
            <div className="mb-6 flex items-center justify-between gap-4">
              <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Proof Files</h3>
              <button
                type="button"
                onClick={closeProofPopup}
                className="rounded-full border border-slate-300 bg-white px-4 py-2 text-slate-900 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                ✖
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {proofLinks.length > 0 ? proofLinks.map(renderFileItem) : (
                <p className="text-slate-600 dark:text-slate-300">No proof files available.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Proof;
