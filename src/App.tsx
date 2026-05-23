import { useState, useEffect } from 'react';
import { Calculator, Save, Trash2, Moon, Sun, CheckCircle, Menu, X } from 'lucide-react';

const App = () => {
  const [activeTab, setActiveTab] = useState('calc');
  const [history, setHistory] = useState<any[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('tax-history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2000);
  };

  const saveRecord = (record: any) => {
    const newHistory = [...history, { ...record, id: Date.now(), date: new Date().toLocaleDateString() }];
    setHistory(newHistory);
    localStorage.setItem('tax-history', JSON.stringify(newHistory));
    showToast("Scenario saved to your dashboard!");
  };

  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-500 flex flex-col">
        <nav className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b dark:border-slate-800 sticky top-0 z-50 px-4 md:px-8 lg:px-12 py-4 flex justify-between items-center shadow-sm">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-black text-green-700 dark:text-green-500 flex items-center gap-2">
              <div className="bg-green-700 p-1.5 rounded text-white shadow-lg"><Calculator size={18} /></div> 
              TaxCalc
            </h1>
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              {isDarkMode ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-slate-600" />}
            </button>
          </div>

          <div className="hidden md:flex gap-2 items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button onClick={() => setActiveTab('calc')} className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${activeTab === 'calc' ? 'bg-white dark:bg-slate-700 shadow-sm text-green-700 dark:text-green-400' : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'}`}>Calculator</button>
            <button onClick={() => setActiveTab('dash')} className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${activeTab === 'dash' ? 'bg-white dark:bg-slate-700 shadow-sm text-green-700 dark:text-green-400' : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'}`}>Dashboard</button>
          </div>
          
          <button className="md:hidden p-2" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </nav>

        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 top-[73px] bg-white dark:bg-slate-900 z-40 p-4 border-t">
            <div className="space-y-4">
              <button onClick={() => {setActiveTab('calc'); setMobileMenuOpen(false)}} className="w-full text-left p-4 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold">Calculator</button>
              <button onClick={() => {setActiveTab('dash'); setMobileMenuOpen(false)}} className="w-full text-left p-4 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold">Dashboard</button>
            </div>
          </div>
        )}

        <main className="flex-grow w-full max-w-7xl mx-auto px-4 py-8 md:px-8 lg:px-12">
          {activeTab === 'calc' ? <CalculatorSection onSave={saveRecord} toast={toast} /> : <DashboardSection history={history} setHistory={setHistory} />}
        </main>

        <footer className="border-t dark:border-slate-800 py-8 px-4 text-center">
          <p className="text-slate-400 dark:text-slate-600 text-xs font-bold uppercase tracking-widest">
            © 2026 TaxCalc Pro Nigeria • Fiscal Compliance Tool
          </p>
        </footer>
      </div>
    </div>
  );
};

interface CalculatorSectionProps {
  onSave: (record: any) => void;
  toast: string | null;
}

function CalculatorSection({ onSave, toast }: CalculatorSectionProps) {
  const [type, setType] = useState('ind');
  const [formData, setFormData] = useState({ salary: 0, rent: 0, other: 0, pension: 0, nhf: 0, nhis: 0, taxPaid: 0, turnover: 0, profit: 0 });
  const [results, setResults] = useState<any>(null);

  const calculate = () => {
    let output: any = { tax: 0, type: '', taxable: 0, breakdown: [], stats: {} };
    if (type === 'ind') {
      const gross = (formData.salary * 12) + formData.other;
      const rentRelief = Math.min(formData.rent * 0.2, 500000);
      const statDeductions = (formData.pension + formData.nhf + formData.nhis) * 12;
      const taxable = Math.max(0, gross - statDeductions - rentRelief);
      const bands = [{m: 800000, r: 0}, {m: 3000000, r: 0.15}, {m: 12000000, r: 0.18}, {m: 25000000, r: 0.21}, {m: 50000000, r: 0.23}, {m: Infinity, r: 0.25}];
      let tax = 0, rem = taxable, prev = 0;
      let breakdown = [];
      for(let b of bands) {
        let bandLimit = b.m === Infinity ? rem : Math.min(rem, b.m - prev);
        if (bandLimit > 0) {
          breakdown.push({ label: `On first ${prev === 0 ? '' : prev.toLocaleString() + '-'}₦${b.m === Infinity ? 'Above' : b.m.toLocaleString()} @ ${b.r*100}%`, val: bandLimit * b.r });
          tax += bandLimit * b.r;
          rem -= bandLimit;
        }
        prev = b.m;
      }
      output = { tax, net: tax - formData.taxPaid, type: 'Individual PIT', taxable, breakdown, stats: { gross, rentRelief, statDeductions } };
    } else {
      const isSmall = formData.turnover <= 50000000;
      const cit = isSmall ? 0 : formData.profit * 0.3;
      const devLevy = formData.profit * 0.04;
      output = { tax: cit + devLevy, net: cit + devLevy, type: isSmall ? 'Small Company (CIT 0%)' : 'Large Company (CIT 30%)', taxable: formData.profit, breakdown: [{label: 'Corporate Income Tax', val: cit}, {label: 'Education/Dev Levy (4%)', val: devLevy}] };
    }
    setResults(output);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border dark:border-slate-800 shadow-sm">
        <div className="flex gap-2 mb-8 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
          <button onClick={() => setType('ind')} className={`flex-1 py-3 rounded-xl font-bold transition-all ${type==='ind' ? 'bg-white dark:bg-slate-700 shadow text-green-700 dark:text-green-400' : 'text-slate-500'}`}>Individual</button>
          <button onClick={() => setType('bus')} className={`flex-1 py-3 rounded-xl font-bold transition-all ${type==='bus' ? 'bg-white dark:bg-slate-700 shadow text-green-700 dark:text-green-400' : 'text-slate-500'}`}>Corporate</button>
        </div>
        <div className="space-y-4">
          {type === 'ind' ? (
            <>
              <InputField label="Monthly Gross Salary" val={formData.salary} onChange={v => setFormData({...formData, salary: v})} />
              <InputField label="Annual Rent Paid" val={formData.rent} onChange={v => setFormData({...formData, rent: v})} />
              <InputField label="Other Annual Taxable Income" val={formData.other} onChange={v => setFormData({...formData, other: v})} />
              <InputField label="Monthly Pension/NHF/NHIS" val={formData.pension + formData.nhf + formData.nhis} onChange={v => setFormData({...formData, pension: v/3})} />
              <InputField label="Total PAYE Paid" val={formData.taxPaid} onChange={v => setFormData({...formData, taxPaid: v})} />
            </>
          ) : (
            <>
              <InputField label="Annual Turnover" val={formData.turnover} onChange={v => setFormData({...formData, turnover: v})} />
              <InputField label="Assessable Profit" val={formData.profit} onChange={v => setFormData({...formData, profit: v})} />
            </>
          )}
        </div>
        <button onClick={calculate} className="w-full mt-8 bg-green-700 text-white py-4 rounded-xl font-black hover:bg-green-800 transition-all">Calculate Liability</button>
      </div>

      {results && (
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900 dark:bg-slate-800 p-8 md:p-10 rounded-3xl text-white shadow-xl">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">{results.type}</h2>
            <div className="text-4xl md:text-5xl font-black my-4">₦{results.tax.toLocaleString()}</div>
            <button onClick={() => onSave(results)} className="flex items-center gap-2 bg-green-700 px-6 py-2 rounded-lg font-bold text-sm hover:bg-green-600 transition-colors"><Save size={16}/> Save Scenario</button>
            {toast && (
              <div className="mt-4 text-green-400 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
                <CheckCircle size={16} /> {toast}
              </div>
            )}
          </div>
          
          {results.breakdown && results.breakdown.length > 0 && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border dark:border-slate-800 shadow-sm text-sm">
              <h3 className="font-bold mb-4">Calculation Breakdown</h3>
              {type === 'ind' && (
                <div className="space-y-2 mb-4 text-slate-500 border-b pb-4 dark:border-slate-800">
                  <p>Gross Income: ₦{results.stats.gross?.toLocaleString()}</p>
                  <p>Taxable Income: ₦{results.taxable.toLocaleString()}</p>
                </div>
              )}
              {results.breakdown.map((b: any, i: number) => (
                <div key={i} className="flex justify-between py-1">
                  <span className="text-slate-600 dark:text-slate-400">{b.label}</span>
                  <span className="font-bold">₦{b.val.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface DashboardSectionProps {
  history: any[];
  setHistory: (history: any[]) => void;
}

function DashboardSection({ history, setHistory }: DashboardSectionProps) {
  const deleteRecord = (id: number) => {
    const updated = history.filter(h => h.id !== id);
    setHistory(updated);
    localStorage.setItem('tax-history', JSON.stringify(updated));
  };
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border dark:border-slate-800 p-6 md:p-8">
      <h2 className="text-2xl font-black mb-8">Saved Scenarios</h2>
      {history.length === 0 ? (
        <p className="text-slate-500 text-center py-12">No saved scenarios yet. Calculate and save your first tax scenario!</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {history.map(h => (
            <div key={h.id} className="p-6 border dark:border-slate-800 rounded-2xl">
              <div className="flex justify-between items-start mb-4">
                <p className="text-2xl font-black text-green-700">₦{h.tax.toLocaleString()}</p>
                <button onClick={() => deleteRecord(h.id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={18}/></button>
              </div>
              <p className="text-xs font-black uppercase text-slate-400">{h.type} • {h.date}</p>
              {h.breakdown && h.breakdown.length > 0 && (
                <div className="mt-4 text-[10px] text-slate-500 bg-slate-50 dark:bg-slate-800 p-3 rounded-lg">
                   {h.breakdown.map((b: any, i: number) => <p key={i} className="truncate">{b.label}: ₦{b.val.toLocaleString()}</p>)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface InputFieldProps {
  label: string;
  val: number;
  onChange: (value: number) => void;
}

function InputField({ label, val, onChange }: InputFieldProps) {
  const [displayValue, setDisplayValue] = useState(val.toString());
  
  useEffect(() => { 
    setDisplayValue(val === 0 ? "" : val.toLocaleString()); 
  }, [val]);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/,/g, '');
    if (rawValue === "") { 
      setDisplayValue(""); 
      onChange(0); 
    }
    else if (!isNaN(Number(rawValue))) { 
      setDisplayValue(Number(rawValue).toLocaleString()); 
      onChange(Number(rawValue)); 
    }
  };
  
  return (
    <div className="w-full">
      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">{label}</label>
      <input 
        type="text" 
        value={displayValue} 
        onChange={handleChange} 
        className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-xl p-3 font-semibold mt-1 transition-all focus:ring-2 focus:ring-green-600 outline-none" 
        placeholder="0" 
      />
    </div>
  );
}

export default App;
