import React, { useState, useEffect, useRef, useCallback, Fragment } from 'react';
import { summarizeText, checkGrammar, extractTextFromImage, getCurrencyRate, createChat } from './services/geminiService';
import { mergePdfs, splitPdf } from './utils/pdfUtils';
import type { Chat } from '@google/genai';

// --- TYPE DEFINITIONS ---
enum ToolName {
  SUMMARIZER = 'Text Summarizer',
  GRAMMAR = 'Grammar & Spell Checker',
  OCR = 'Image to Text (OCR)',
  UNIT = 'Unit Converter',
  CURRENCY = 'Currency Converter',
  PDF = 'PDF Tools',
  CHAT = 'AI Chat Bot',
}

interface Tool {
  id: ToolName;
  slug: string;
  title: string;
  description: string;
  Icon: React.FC<React.SVGProps<SVGSVGElement>>;
  Component: React.FC;
}

// --- ICONS ---
const SummarizeIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.125 2.25h-4.5c-1.125 0-2.063.938-2.063 2.063v15.375c0 1.125.938 2.063 2.063 2.063h12.75c1.125 0 2.063-.938 2.063-2.063V12.375m-14.25-9.75h4.5m-4.5 3.75h4.5m-4.5 3.75h4.5m-4.5 3.75h4.5m-1.5-12.375v4.5m0-4.5h4.5m-4.5 0l4.5 4.5" />
  </svg>
);

const GrammarIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
  </svg>
);

const OcrIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m-16.5 0a2.25 2.25 0 00-1.883 2.542l.857 6a2.25 2.25 0 002.227 1.932H19.05a2.25 2.25 0 002.227-1.932l.857-6a2.25 2.25 0 00-1.883-2.542m-16.5 0A2.25 2.25 0 013.75 7.5h16.5a2.25 2.25 0 012.25 2.25m-18.75 0h18.75v.006c.144.023.284.05.421.082a2.25 2.25 0 011.94 2.055l.406 4.5a2.25 2.25 0 01-2.25 2.492H3.375a2.25 2.25 0 01-2.25-2.492l.406-4.5a2.25 2.25 0 011.94-2.055c.137-.032.277-.059.421-.082v-.006z" />
  </svg>
);

const UnitIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75l-3 3m0 0l3 3m-3-3h18m-3 8.25l3-3m0 0l-3-3m3 3H3" />
  </svg>
);

const CurrencyIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.826-1.106-2.157 0-2.983L12 6h.01M12 6h.01M12 6h.01M12 18h.01M12 18h.01M12 18h.01M12 12h.01M12 12h.01" />
  </svg>
);

const PdfIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
  </svg>
);

const ChatIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.125 1.125 0 01.792-.332c.399-.026.795-.058 1.19-.091.4-.033.79-.071 1.176-.114a2.25 2.25 0 001.987-2.333c.01-.11.017-.22.017-.334V9.75c0-1.6-1.123-2.994-2.707-3.227-1.087-.16-2.185-.283-3.293-.369V3.25a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 3.25v6.51c0 .11.007.22.017.334z" />
  </svg>
);

const MoonIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
  </svg>
);

const SunIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.95-4.243l-1.591 1.591M5.25 12H3m4.243-4.95l1.591-1.591M12 12a2.25 2.25 0 00-2.25 2.25 2.25 2.25 0 002.25 2.25c1.242 0 2.25-1.008 2.25-2.25a2.25 2.25 0 00-2.25-2.25z" />
  </svg>
);


// --- HELPER COMPONENTS ---

const Spinner: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={`animate-spin ${className || 'h-5 w-5 text-white'}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const AppButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { isLoading?: boolean }> = ({ children, isLoading, ...props }) => (
  <button
    {...props}
    disabled={isLoading || props.disabled}
    className={`w-full flex justify-center items-center gap-2 rounded-md bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:bg-indigo-300 disabled:cursor-not-allowed transition-colors duration-200 ${props.className}`}
  >
    {isLoading ? <Spinner /> : children}
  </button>
);

const ThemeToggle: React.FC<{ theme: string, onToggle: () => void }> = ({ theme, onToggle }) => (
  <button
    onClick={onToggle}
    className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-slate-50 dark:focus:ring-offset-slate-900 transition-colors duration-200"
    aria-label="Toggle dark mode"
  >
    {theme === 'dark' ? (
      <SunIcon className="w-6 h-6" />
    ) : (
      <MoonIcon className="w-6 h-6" />
    )}
  </button>
);


// --- TOOL IMPLEMENTATIONS ---

const TextSummarizer: React.FC = () => {
    const [text, setText] = useState('');
    const [summary, setSummary] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSummarize = async () => {
        if (!text.trim()) {
            setError('Please enter some text to summarize.');
            return;
        }
        setIsLoading(true);
        setError('');
        setSummary('');
        try {
            const result = await summarizeText(text);
            setSummary(result);
        } catch (e) {
            setError('Failed to summarize text. Please try again.');
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="flex flex-col gap-4">
            <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">Enter Text to Summarize</h3>
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your text here..."
                className="w-full h-48 p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600"
                disabled={isLoading}
            />
            <AppButton onClick={handleSummarize} isLoading={isLoading}>Summarize</AppButton>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            {summary && (
                <div className="mt-4 p-4 bg-slate-100 dark:bg-slate-800 rounded-md">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">Summary:</h4>
                    <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{summary}</p>
                </div>
            )}
        </div>
    );
};

const GrammarChecker: React.FC = () => {
    const [text, setText] = useState('');
    const [correctedText, setCorrectedText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleCheck = async () => {
        if (!text.trim()) {
            setError('Please enter some text to check.');
            return;
        }
        setIsLoading(true);
        setError('');
        setCorrectedText('');
        try {
            const result = await checkGrammar(text);
            setCorrectedText(result);
        } catch (e) {
            setError('Failed to check grammar. Please try again.');
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="flex flex-col gap-4">
            <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">Enter Text to Correct</h3>
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your text with grammar or spelling mistakes..."
                className="w-full h-48 p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600"
                disabled={isLoading}
            />
            <AppButton onClick={handleCheck} isLoading={isLoading}>Correct Grammar & Spelling</AppButton>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            {correctedText && (
                <div className="mt-4 p-4 bg-slate-100 dark:bg-slate-800 rounded-md">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">Corrected Text:</h4>
                    <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{correctedText}</p>
                </div>
            )}
        </div>
    );
};

const ImageToText: React.FC = () => {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [extractedText, setExtractedText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
            setExtractedText('');
            setError('');
        }
    };

    const handleExtract = async () => {
        if (!imageFile) {
            setError('Please select an image file.');
            return;
        }
        setIsLoading(true);
        setError('');
        setExtractedText('');

        const reader = new FileReader();
        reader.readAsDataURL(imageFile);
        
        reader.onload = async (event) => {
            try {
                if (!event.target?.result) {
                    throw new Error("Could not read file data.");
                }
                const base64 = (event.target.result as string).split(',')[1];
                const result = await extractTextFromImage(base64, imageFile.type);
                setExtractedText(result);
            } catch (e) {
                setError('Failed to extract text. Please try again.');
                console.error(e);
            } finally {
                setIsLoading(false);
            }
        };

        reader.onerror = () => {
             setError('Failed to read file.');
             setIsLoading(false);
        };
    };

    return (
        <div className="flex flex-col gap-4 items-center">
            <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">Upload an Image to Extract Text</h3>
            <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileChange}
                className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-slate-700 dark:file:text-slate-200 dark:hover:file:bg-slate-600"
            />
            {preview && <img src={preview} alt="Preview" className="max-h-60 mt-4 rounded-md border dark:border-slate-600" />}
            <AppButton onClick={handleExtract} isLoading={isLoading} disabled={!imageFile}>Extract Text</AppButton>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            {extractedText && (
                <div className="mt-4 p-4 w-full bg-slate-100 dark:bg-slate-800 rounded-md">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">Extracted Text:</h4>
                    <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{extractedText}</p>
                </div>
            )}
        </div>
    );
};

// Define conversion data outside the component for stability.
const UNIT_CONVERSION_DATA = {
    Length: { meters: 1, feet: 3.28084, inches: 39.3701 },
    Weight: { kilograms: 1, pounds: 2.20462, ounces: 35.274 },
    Temperature: {
        Celsius: (c: number) => ({ Fahrenheit: (c * 9/5) + 32, Kelvin: c + 273.15 }),
        Fahrenheit: (f: number) => ({ Celsius: (f - 32) * 5/9, Kelvin: (f - 32) * 5/9 + 273.15 }),
        Kelvin: (k: number) => ({ Celsius: k - 273.15, Fahrenheit: (k - 273.15) * 9/5 + 32 }),
    },
};

const UnitConverter: React.FC = () => {
    const units = UNIT_CONVERSION_DATA;

    const [category, setCategory] = useState<keyof typeof units>('Length');
    const [fromUnit, setFromUnit] = useState('meters');
    const [toUnit, setToUnit] = useState('feet');
    const [value, setValue] = useState('1');
    const [result, setResult] = useState('');

    useEffect(() => {
        const catUnits = Object.keys(units[category]);
        setFromUnit(catUnits[0]);
        setToUnit(catUnits[1] || catUnits[0]);
        setValue('1');
    }, [category, units]);

    useEffect(() => {
        // This check prevents a crash when the category changes, as the `fromUnit`
        // may be from the old category for one render cycle.
        const validUnits = Object.keys(units[category]);
        if (!validUnits.includes(fromUnit)) {
            return;
        }

        const val = parseFloat(value);
        if (isNaN(val) || fromUnit === toUnit) {
            setResult(value);
            return;
        }

        let conversionResult: number;
        if (category === 'Temperature') {
            const tempUnits = units.Temperature as any;
            conversionResult = tempUnits[fromUnit](val)[toUnit];
        } else {
            const baseUnits = units[category] as any;
            const valueInBase = val / baseUnits[fromUnit];
            conversionResult = valueInBase * baseUnits[toUnit];
        }
        setResult(conversionResult.toFixed(4));

    }, [value, fromUnit, toUnit, category, units]);

    const unitOptions = Object.keys(units[category]);

    return (
        <div className="flex flex-col gap-4">
             <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">Convert Units</h3>
            <select value={category} onChange={e => setCategory(e.target.value as keyof typeof units)} className="p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600">
                {Object.keys(units).map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
            <div className="flex items-center gap-2">
                <input type="number" value={value} onChange={e => setValue(e.target.value)} className="w-full p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600" />
                <select value={fromUnit} onChange={e => setFromUnit(e.target.value)} className="p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600">
                    {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
                <span className="dark:text-white">to</span>
                 <select value={toUnit} onChange={e => setToUnit(e.target.value)} className="p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600">
                    {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
            </div>
            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-md text-center">
                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{result}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{toUnit}</p>
            </div>
        </div>
    );
};

const CurrencyConverter: React.FC = () => {
    const currencies = ['USD', 'EUR', 'JPY', 'GBP', 'AUD', 'CAD', 'CHF', 'CNY', 'INR'];
    const [fromCurrency, setFromCurrency] = useState('USD');
    const [toCurrency, setToCurrency] = useState('EUR');
    const [amount, setAmount] = useState('100');
    const [result, setResult] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleConvert = useCallback(async () => {
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount)) {
            setError('Please enter a valid amount.');
            return;
        }
        if (fromCurrency === toCurrency) {
            setResult(amount);
            return;
        }
        setIsLoading(true);
        setError('');
        try {
            const rate = await getCurrencyRate(fromCurrency, toCurrency);
            setResult((numAmount * rate).toFixed(2));
        } catch (e) {
            setError('Failed to fetch exchange rate. Please try again.');
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    }, [amount, fromCurrency, toCurrency]);

    useEffect(() => {
        handleConvert();
    }, [handleConvert]);

    return (
        <div className="flex flex-col gap-4">
            <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">Live Currency Converter</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Amount</label>
                    <input type="number" value={amount} onChange={e => setAmount(e.target.value)} className="w-full mt-1 p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600" />
                </div>
                <div>
                     <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">From</label>
                    <select value={fromCurrency} onChange={e => setFromCurrency(e.target.value)} className="w-full mt-1 p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600">
                        {currencies.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">To</label>
                    <select value={toCurrency} onChange={e => setToCurrency(e.target.value)} className="w-full mt-1 p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600">
                        {currencies.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>
            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-md text-center">
                {isLoading ? <Spinner className="h-8 w-8 text-indigo-600 mx-auto" /> :
                <>
                    <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{result}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{toCurrency}</p>
                </>
                }
            </div>
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            <p className="text-xs text-slate-400 text-center">Rates are fetched in real-time and may have slight delays.</p>
        </div>
    );
};

const PdfTools: React.FC = () => {
    type Tool = 'merge' | 'split';
    const [activeTool, setActiveTool] = useState<Tool>('merge');
    const [files, setFiles] = useState<FileList | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFiles(e.target.files);
        setError('');
        setMessage('');
    };
    
    const downloadFile = (blob: Blob, filename: string) => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    const handleProcess = async () => {
        if (!files || files.length === 0) {
            setError('Please select one or more PDF files.');
            return;
        }

        setIsLoading(true);
        setError('');
        setMessage('');

        try {
            if (activeTool === 'merge') {
                if (files.length < 2) {
                    setError('Please select at least two files to merge.');
                    setIsLoading(false);
                    return;
                }
                setMessage('Merging PDFs...');
                const mergedPdfBytes = await mergePdfs(Array.from(files));
                const blob = new Blob([mergedPdfBytes], { type: 'application/pdf' });
                downloadFile(blob, 'merged.pdf');
                setMessage('Merge complete! Your download should start automatically.');
            } else if (activeTool === 'split') {
                 if (files.length > 1) {
                    setError('Please select only one file to split.');
                    setIsLoading(false);
                    return;
                }
                setMessage('Splitting PDF...');
                const zipBlob = await splitPdf(files[0]);
                downloadFile(zipBlob, 'split_pages.zip');
                setMessage('Split complete! A zip file with all pages will be downloaded.');
            }
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`An error occurred while processing the PDF. ${errorMessage}`);
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">PDF Toolkit</h3>
            <div className="flex border-b dark:border-slate-600">
                <button onClick={() => setActiveTool('merge')} className={`px-4 py-2 text-sm font-medium ${activeTool === 'merge' ? 'border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>Merge</button>
                <button onClick={() => setActiveTool('split')} className={`px-4 py-2 text-sm font-medium ${activeTool === 'split' ? 'border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>Split</button>
            </div>
            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-md">
                <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">{activeTool === 'merge' ? 'Merge PDFs' : 'Split PDF'}</h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                    {activeTool === 'merge' ? 'Combine multiple PDF files into one single document.' : 'Split a single PDF into separate one-page PDF files.'}
                </p>
                <input
                    type="file"
                    accept="application/pdf"
                    multiple={activeTool === 'merge'}
                    onChange={handleFileChange}
                    className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-slate-700 dark:file:text-slate-200 dark:hover:file:bg-slate-600"
                />
            </div>
            <AppButton onClick={handleProcess} isLoading={isLoading} disabled={!files || files.length === 0}>
                {activeTool === 'merge' ? 'Merge & Download' : 'Split & Download'}
            </AppButton>
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            {message && <p className="text-green-600 text-sm text-center">{message}</p>}
             <p className="text-xs text-slate-400 text-center">Note: Compression is a complex process and is not included in this toolset.</p>
        </div>
    );
};


interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}

const AiChatBot: React.FC = () => {
    const [chat, setChat] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setChat(createChat());
        setMessages([{ role: 'model', text: 'Hello! How can I help you today?' }]);
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages]);
    
    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userInput.trim() || !chat || isLoading) return;
        
        const userMessage: ChatMessage = { role: 'user', text: userInput };
        setMessages(prev => [...prev, userMessage]);
        setUserInput('');
        setIsLoading(true);

        try {
            const response = await chat.sendMessage({ message: userInput });
            const modelMessage: ChatMessage = { role: 'model', text: response.text };
            setMessages(prev => [...prev, modelMessage]);
        } catch (error) {
            console.error("Chat error:", error);
            const errorMessage: ChatMessage = { role: 'model', text: "Sorry, I encountered an error. Please try again." };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="flex flex-col h-[70vh] max-h-[500px]">
            <div className="flex-1 overflow-y-auto p-4 bg-slate-100 dark:bg-slate-800 rounded-t-md space-y-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-lg ${msg.role === 'user' ? 'bg-indigo-500 text-white' : 'bg-white dark:bg-slate-700 dark:text-slate-200'}`}>
                            <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                       <div className="px-4 py-2 rounded-lg bg-white dark:bg-slate-700">
                           <Spinner className="h-5 w-5 text-indigo-500" />
                       </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleSend} className="p-4 border-t dark:border-slate-600 flex items-center gap-2 bg-white dark:bg-slate-800 rounded-b-md">
                <input
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    placeholder="Ask me anything..."
                    className="flex-1 p-2 border rounded-md dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600 focus:ring-indigo-500 focus:border-indigo-500"
                    disabled={isLoading}
                />
                <button type="submit" disabled={isLoading || !userInput.trim()} className="p-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-500 disabled:bg-indigo-300">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6"><path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" /></svg>
                </button>
            </form>
        </div>
    );
};


// --- TOOL CONFIGURATION ---
const createSlug = (name: string) => name.toLowerCase().replace(/\s*&\s*/g, '-').replace(/\s+/g, '-');

const TOOLS: Tool[] = [
    { id: ToolName.SUMMARIZER, slug: createSlug(ToolName.SUMMARIZER), title: 'Text Summarizer', description: 'Generate a concise summary from any long text.', Icon: SummarizeIcon, Component: TextSummarizer },
    { id: ToolName.GRAMMAR, slug: createSlug(ToolName.GRAMMAR), title: 'Grammar & Spell Checker', description: 'Fix grammar and spelling mistakes in any text.', Icon: GrammarIcon, Component: GrammarChecker },
    { id: ToolName.OCR, slug: createSlug(ToolName.OCR), title: 'Image to Text (OCR)', description: 'Extract and display text from an uploaded image.', Icon: OcrIcon, Component: ImageToText },
    { id: ToolName.UNIT, slug: createSlug(ToolName.UNIT), title: 'Unit Converter', description: 'Convert length, weight, temperature, and more.', Icon: UnitIcon, Component: UnitConverter },
    { id: ToolName.CURRENCY, slug: createSlug(ToolName.CURRENCY), title: 'Currency Converter', description: 'Real-time currency exchange calculator with live rates.', Icon: CurrencyIcon, Component: CurrencyConverter },
    { id: ToolName.PDF, slug: createSlug(ToolName.PDF), title: 'PDF Tools', description: 'Merge or split your PDF documents with ease.', Icon: PdfIcon, Component: PdfTools },
    { id: ToolName.CHAT, slug: createSlug(ToolName.CHAT), title: 'AI Chat Bot', description: 'Get instant answers to your questions from an AI.', Icon: ChatIcon, Component: AiChatBot },
];
const toolBySlug = TOOLS.reduce((acc, tool) => ({ ...acc, [tool.slug]: tool }), {} as Record<string, Tool>);

// --- LAYOUT COMPONENTS ---

const ToolCard: React.FC<{ tool: Tool }> = ({ tool }) => (
    <a
        href={`#/${tool.slug}`}
        className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md hover:shadow-lg cursor-pointer flex flex-col items-start gap-4 transition-all duration-200 ease-in-out hover:scale-[1.03] hover:-translate-y-1"
    >
        <div className="bg-indigo-100 dark:bg-indigo-900/50 p-3 rounded-full">
            <tool.Icon className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
        </div>
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">{tool.title}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">{tool.description}</p>
    </a>
);

const AppHeader: React.FC = () => (
    <header className="text-center py-12 px-4">
        <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-purple-500">
            OmniTool
        </h1>
        <p className="mt-2 text-lg text-slate-600 dark:text-slate-400">Your All-in-One Problem Solving Suite</p>
    </header>
);

const AppFooter: React.FC = () => (
    <footer className="text-center p-4 text-sm text-slate-500 dark:text-slate-400">
        <p>&copy; {new Date().getFullYear()} OmniTool. Built for modern productivity.</p>
    </footer>
);

// --- PAGE COMPONENTS ---

const HomePage: React.FC = () => (
    <>
        <AppHeader />
        <main className="container mx-auto px-4 pb-16">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {TOOLS.map(tool => (
                    <ToolCard key={tool.id} tool={tool} />
                ))}
            </div>
        </main>
    </>
);

const ToolPage: React.FC<{ tool: Tool }> = ({ tool }) => {
    const { Component, title } = tool;
    return (
        <main className="container mx-auto px-4 py-8">
            <div className="mb-8">
                <a href="#/" className="inline-flex items-center gap-2 text-sm text-indigo-600 dark:text-indigo-400 hover:underline">
                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                    </svg>
                    Back to Home
                </a>
            </div>
             <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg w-full max-w-3xl mx-auto">
                 <div className="p-4 border-b dark:border-slate-700">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200">{title}</h2>
                </div>
                <div className="p-6">
                    <Component />
                </div>
            </div>
        </main>
    );
};


// --- MAIN ROUTER ---
export default function App() {
    const [hash, setHash] = useState(() => window.location.hash);
    const [theme, setTheme] = useState(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) return savedTheme;
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    });

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
    };

    useEffect(() => {
        const handleHashChange = () => {
            setHash(window.location.hash);
            window.scrollTo(0,0);
        };
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    const slug = hash.replace(/^#\/?/, '');
    const activeTool = toolBySlug[slug];

     useEffect(() => {
        if (activeTool) {
            document.title = `${activeTool.title} | OmniTool`;
        } else {
            document.title = 'OmniTool - 7-in-1 Problem Solver';
        }
    }, [activeTool]);

    return (
        <div className="min-h-screen text-slate-800 dark:text-slate-200 flex flex-col relative">
            <div className="absolute top-4 right-4 z-10">
                <ThemeToggle theme={theme} onToggle={toggleTheme} />
            </div>
            <div className="flex-grow">
                {activeTool ? <ToolPage tool={activeTool} /> : <HomePage />}
            </div>
            <AppFooter />
        </div>
    );
}