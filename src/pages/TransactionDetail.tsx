import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, DollarSign, TrendingUp, TrendingDown, Calendar, User, FileText } from 'lucide-react';

interface TransactionInfo {
  id: string;
  client_id: string | null;
  clients: { first_name: string | null; last_name: string | null; company: string | null } | null;
  amount: number;
  type: string;
  note: string | null;
  created_at: string;
}

interface TransactionDetailProps {
  transactionId: string;
  onBack: () => void;
}

export default function TransactionDetail({ transactionId, onBack }: TransactionDetailProps) {
  const [transaction, setTransaction] = useState<TransactionInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTransactionData();
  }, [transactionId]);

  const loadTransactionData = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*, clients(first_name, last_name, company)')
        .eq('id', transactionId)
        .single();

      if (error) throw error;
      setTransaction(data);
    } catch (error) {
      console.error('Error loading transaction:', error);
    } finally {
      setLoading(false);
    }
  };

  const getClientDisplay = () => {
    if (!transaction?.clients) return 'Genel';
    const { first_name, last_name, company } = transaction.clients;
    if (company) return company;
    return `${first_name || ''} ${last_name || ''}`.trim() || 'İsimsiz';
  };

  const getTransactionTypeInfo = () => {
    if (!transaction) return { label: '', color: '', bgColor: '', icon: DollarSign };

    switch (transaction.type) {
      case 'odeme':
        return {
          label: 'Ödeme',
          color: 'text-green-700',
          bgColor: 'bg-green-100',
          icon: TrendingUp
        };
      case 'alacak':
        return {
          label: 'Alacak',
          color: 'text-blue-700',
          bgColor: 'bg-blue-100',
          icon: DollarSign
        };
      case 'borc':
        return {
          label: 'Borç',
          color: 'text-red-700',
          bgColor: 'bg-red-100',
          icon: TrendingDown
        };
      default:
        return {
          label: transaction.type,
          color: 'text-slate-700',
          bgColor: 'bg-slate-100',
          icon: DollarSign
        };
    }
  };

  if (loading) {
    return <div className="text-center py-8">Yükleniyor...</div>;
  }

  if (!transaction) {
    return <div className="text-center py-8">İşlem bulunamadı</div>;
  }

  const typeInfo = getTransactionTypeInfo();
  const TypeIcon = typeInfo.icon;

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Geri
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-slate-50 to-slate-100 p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`${typeInfo.bgColor} p-4 rounded-xl`}>
                <TypeIcon className={`w-8 h-8 ${typeInfo.color}`} />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{typeInfo.label}</h2>
                <p className="text-slate-600 mt-1">İşlem Detayları</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-600">Tutar</p>
              <p className={`text-4xl font-bold ${typeInfo.color}`}>
                ₺{Number(transaction.amount).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <div className="bg-slate-100 p-3 rounded-lg">
                <Calendar className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Tarih</p>
                <p className="text-slate-900 font-medium">
                  {new Date(transaction.created_at).toLocaleDateString('tr-TR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="bg-slate-100 p-3 rounded-lg">
                <User className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Müşteri</p>
                <p className="text-slate-900 font-medium">{getClientDisplay()}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className={`${typeInfo.bgColor} p-3 rounded-lg`}>
                <TypeIcon className={`w-5 h-5 ${typeInfo.color}`} />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">İşlem Tipi</p>
                <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${typeInfo.bgColor} ${typeInfo.color}`}>
                  {typeInfo.label}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="bg-slate-100 p-3 rounded-lg">
                <DollarSign className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Tutar</p>
                <p className={`text-2xl font-bold ${typeInfo.color}`}>
                  ₺{Number(transaction.amount).toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {transaction.note && (
            <div className="flex items-start gap-3 pt-6 border-t border-slate-200">
              <div className="bg-slate-100 p-3 rounded-lg">
                <FileText className="w-5 h-5 text-slate-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-slate-600 mb-2">Not</p>
                <p className="text-slate-900 bg-slate-50 p-4 rounded-lg border border-slate-200">
                  {transaction.note}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
