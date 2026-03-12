import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, BookOpen, Image as ImageIcon, Loader2, Send, RotateCcw, Download, Share2, FileText, Check, MessageCircle } from 'lucide-react';
import { generateScene, SceneData } from './services/geminiService';

export default function App() {
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SceneData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isShared, setIsShared] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [needsApiKey, setNeedsApiKey] = useState(false);

  // Load from URL on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const query = params.get('q');
    if (query) {
      setDescription(query);
    }
  }, []);

  const handleGenerate = async () => {
    if (!description.trim()) return;

    setIsLoading(true);
    setError(null);
    try {
      const data = await generateScene(description);
      setResult(data);
      setNeedsApiKey(false);
    } catch (err: any) {
      console.error(err);
      const message = err?.message || 'Unknown error';
      
      if (message.includes('API key not valid') || message.includes('400') || message.includes('403') || message.includes('permission')) {
        setNeedsApiKey(true);
        setError('No tienes permiso para usar este modelo o la clave no es válida. Por favor, intenta seleccionar una clave diferente o asegúrate de tener acceso.');
      } else {
        setError(`Failed to generate scene: ${message}. Please try again.`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectKey = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setError(null);
      setNeedsApiKey(false);
    } else {
      setError('Para configurar la clave, abre la aplicación desde el editor de AI Studio y ve al menú "Settings" (rueda dentada).');
    }
  };

  const handleReset = () => {
    setDescription('');
    setResult(null);
    setError(null);
    window.history.replaceState({}, '', window.location.pathname);
  };

  const downloadImage = () => {
    if (!result?.imageUrl) return;
    const link = document.createElement('a');
    link.href = result.imageUrl;
    link.download = `scene-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadQuestions = () => {
    if (!result?.questions) return;
    const content = `Scene: ${description}\n\nQuestions:\n${result.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `questions-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getShareText = () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set('q', description);
    
    const text = result 
      ? `Check out this English scene: "${description}"\n\nQuestions:\n${result.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}\n\nTry it here: ${shareUrl.toString()}`
      : `Check out this English Scene Generator: ${shareUrl.toString()}`;
    
    return { text, url: shareUrl.toString() };
  };

  const handleWhatsAppShare = () => {
    const { text } = getShareText();
    const encodedText = encodeURIComponent(text);
    // Try deep link first for mobile apps, fallback to wa.me
    const whatsappUrl = `whatsapp://send?text=${encodedText}`;
    const webUrl = `https://wa.me/?text=${encodedText}`;
    
    // Attempt to open the app directly
    window.location.href = whatsappUrl;
    
    // Fallback after a short delay if the app didn't open
    setTimeout(() => {
      if (document.hasFocus()) {
        window.open(webUrl, '_blank');
      }
    }, 500);
  };

  const handleShare = async () => {
    const { text, url } = getShareText();

    const shareData: any = {
      title: 'English Scene Generator',
      text: text,
      url: url,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error('Error sharing:', err);
        copyToClipboard(url);
      }
    } else {
      copyToClipboard(url);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setIsShared(true);
      setTimeout(() => setIsShared(false), 2000);
    } catch (err) {
      console.error('Error copying to clipboard:', err);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans selection:bg-emerald-100">
      <header className="max-w-4xl mx-auto pt-12 px-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-emerald-600 p-2 rounded-lg text-white">
            <BookOpen size={24} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-800">
            English Teacher's Assistant
          </h1>
        </div>
        <p className="text-stone-500 max-w-lg">
          Transform your scene descriptions into illustrations and comprehension questions for your students.
        </p>
      </header>

      <main className="max-w-4xl mx-auto p-6 pb-24">
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6 mb-8">
          <label htmlFor="scene-input" className="block text-sm font-medium text-stone-700 mb-2">
            Describe the scene
          </label>
          <div className="relative">
            <textarea
              id="scene-input"
              rows={3}
              className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none"
              placeholder="e.g., A man playing guitar while a dog listens..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isLoading}
            />
          </div>
          
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={handleGenerate}
              disabled={isLoading || !description.trim()}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-emerald-200"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Generate
                </>
              )}
            </button>

            <div className="relative flex-1 sm:flex-none">
              <button
                onClick={() => setShowShareMenu(!showShareMenu)}
                className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-stone-600 font-semibold rounded-xl hover:bg-stone-50 transition-colors border border-stone-200 shadow-sm"
              >
                {isShared ? <Check size={20} className="text-emerald-600" /> : <Share2 size={20} />}
                <span>{isShared ? '¡Copiado!' : 'Compartir'}</span>
              </button>

              <AnimatePresence>
                {showShareMenu && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setShowShareMenu(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                      className="absolute bottom-full mb-2 right-0 w-48 bg-white rounded-xl shadow-xl border border-stone-200 py-2 z-20"
                    >
                      <button
                        onClick={() => {
                          handleWhatsAppShare();
                          setShowShareMenu(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2 hover:bg-stone-50 text-stone-700 transition-colors"
                      >
                        <div className="bg-[#25D366] p-1.5 rounded-lg text-white">
                          <MessageCircle size={16} />
                        </div>
                        <span className="text-sm font-medium">WhatsApp</span>
                      </button>
                      
                      <button
                        onClick={() => {
                          handleShare();
                          setShowShareMenu(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2 hover:bg-stone-50 text-stone-700 transition-colors"
                      >
                        <div className="bg-emerald-600 p-1.5 rounded-lg text-white">
                          <Share2 size={16} />
                        </div>
                        <span className="text-sm font-medium">Más opciones</span>
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {result && (
              <button
                onClick={handleReset}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-xl transition-colors"
              >
                <RotateCcw size={20} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl mb-8 text-sm flex flex-col gap-3"
          >
            <p>{error}</p>
            {needsApiKey && (
              <button
                onClick={handleSelectKey}
                className="w-fit px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-colors"
              >
                Configurar Clave API
              </button>
            )}
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-8"
            >
              {/* Illustration Section */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-stone-700 font-bold">
                    <ImageIcon size={20} className="text-emerald-600" />
                    <h2>Illustration</h2>
                  </div>
                  <button
                    onClick={downloadImage}
                    className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-full hover:bg-emerald-100 transition-colors border border-emerald-200 shadow-sm"
                    title="Download Image"
                  >
                    <Download size={14} />
                    Download PNG
                  </button>
                </div>
                <div className="aspect-square bg-white border-2 border-stone-200 rounded-3xl overflow-hidden flex items-center justify-center p-4 shadow-sm">
                  {result.imageUrl ? (
                    <img
                      src={result.imageUrl}
                      alt="Generated scene"
                      className="w-full h-full object-contain rounded-xl"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="text-stone-400 text-sm italic">Image generation failed</div>
                  )}
                </div>
              </section>

              {/* Questions Section */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-stone-700 font-bold">
                    <Send size={20} className="text-emerald-600" />
                    <h2>Questions</h2>
                  </div>
                  <button
                    onClick={downloadQuestions}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 font-bold text-xs rounded-full hover:bg-blue-100 transition-colors border border-blue-200 shadow-sm"
                    title="Download Questions"
                  >
                    <FileText size={14} />
                    Download TXT
                  </button>
                </div>
                <div className="bg-white border border-stone-200 rounded-3xl p-6 space-y-4 shadow-sm">
                  {result.questions.map((question, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="flex gap-4 group"
                    >
                      <span className="flex-shrink-0 w-6 h-6 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center text-xs font-bold">
                        {idx + 1}
                      </span>
                      <p className="text-stone-700 leading-relaxed pt-0.5">
                        {question}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

        {!result && !isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-stone-400 border-2 border-dashed border-stone-200 rounded-3xl">
            <ImageIcon size={48} className="mb-4 opacity-20" />
            <p>Enter a description above to start</p>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-stone-200 py-4 px-6">
        <div className="max-w-4xl mx-auto flex justify-between items-center text-xs text-stone-400">
          <p>© 2026 English Teacher's Assistant</p>
          <p>Powered by Google Gemini</p>
        </div>
      </footer>
    </div>
  );
}
