import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, TrendingUp, TrendingDown, Package, DollarSign } from 'lucide-react';

interface ClientInfo {
  id: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  phone: string | null;
  address: string | null;
}

interface StockMovement {
  id: string;
  product_id: string;
  products: { name: string; unit: string };
  movement_type: string;
  quantity: number;
  unit_price: number | null;
  total_price: number | null;
  entry_date: string;
  created_at: string;
}

interface Transaction {
  id: string;
  amount: number;
  type: string;
  note: string | null;
  created_at: string;
}

interface ClientDetailProps {
  clientId: string;
  onBack: () => void;
}

export default function ClientDetail({ clientId, onBack }: ClientDetailProps) {
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'products' | 'transactions'>('products');

  useEffect(() => {
    loadClientData();
  }, [clientId]);

  const loadClientData = async () => {
    try {
      const [clientRes, movementsRes, transactionsRes, balanceRes] = await Promise.all([
        supabase.from('clients').select('*').eq('id', clientId).single(),
        supabase
          .from('stock_movements')
          .select('*, products(name, unit)')
          .eq('client_id', clientId)
          .order('entry_date', { ascending: false }),
        supabase
          .from('transactions')
          .select('*')
          .eq('client_id', clientId)
          .order('created_at', { ascending: false }),
        supabase.from('v_client_balances').select('balance').eq('client_id', clientId).maybeSingle(),
      ]);

      if (clientRes.error) throw clientRes.error;
      if (movementsRes.error) throw movementsRes.error;
      if (transactionsRes.error) throw transactionsRes.error;

      setClient(clientRes.data);
      setMovements(movementsRes.data || []);
      setTransactions(transactionsRes.data || []);
      setBalance(balanceRes.data?.balance || 0);
    } catch (error) {
      console.error('Error loading client data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getClientName = () => {
    if (!client) return '';
    if (client.company) return client.company;
    return `${client.first_name || ''} ${client.last_name || ''}`.trim() || 'İsimsiz';
  };

  const getTransactionTypeDisplay = (type: string) => {
    switch (type) {
      case 'odeme':
        return { label: 'Ödeme', color: 'bg-green-100 text-green-700', icon: TrendingUp };
      case 'alacak':
        return { label: 'Alacak', color: 'bg-blue-100 text-blue-700', icon: DollarSign };
      case 'borc':
        return { label: 'Borç', color: 'bg-red-100 text-red-700', icon: TrendingDown };
      default:
        return { label: type, color: 'bg-slate-100 text-slate-700', icon: DollarSign };
    }
  };

  if (loading) {
    return <div className="text-center py-8">Yükleniyor...</div>;
  }

  if (!client) {
    return <div className="text-center py-8">Müşteri bulunamadı</div>;
  }

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Geri
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{getClientName()}</h2>
            <div className="mt-2 space-y-1 text-slate-600">
              {client.first_name && (
                <p>
                  Ad Soyad: {client.first_name} {client.last_name}
                </p>
              )}
              {client.phone && <p>Telefon: {client.phone}</p>}
              {client.address && <p>Adres: {client.address}</p>}
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-600">Bakiye</p>
            <p
              className={`text-3xl font-bold ${
                balance > 0 ? 'text-green-600' : balance < 0 ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              ₺{Number(balance).toFixed(2)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {balance > 0 ? 'Alacak' : balance < 0 ? 'Borç' : 'Bakiye Yok'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('products')}
          className={`px-4 py-2 font-medium transition ${
            activeTab === 'products'
              ? 'text-slate-900 border-b-2 border-slate-900'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4" />
            Ürün Hareketleri ({movements.length})
          </div>
        </button>
        <button
          onClick={() => setActiveTab('transactions')}
          className={`px-4 py-2 font-medium transition ${
            activeTab === 'transactions'
              ? 'text-slate-900 border-b-2 border-slate-900'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4" />
            Mali Hareketler ({transactions.length})
          </div>
        </button>
      </div>

      {activeTab === 'products' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {movements.length === 0 ? (
            <div className="p-12 text-center text-slate-600">Henüz ürün hareketi bulunmuyor</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tarih</th>
                    <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Ürün</th>
                    <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tip</th>
                    <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Miktar</th>
                    <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Birim Fiyat</th>
                    <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Toplam</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((movement) => (
                    <tr key={movement.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                      <td className="py-4 px-6 text-slate-900">
                        {new Date(movement.entry_date).toLocaleDateString('tr-TR')}
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-slate-900">{movement.products.name}</div>
                        <div className="text-sm text-slate-500">{movement.products.unit}</div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                            movement.movement_type === 'giriş'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {movement.movement_type === 'giriş' ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          {movement.movement_type}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right text-slate-900 font-medium">
                        {Number(movement.quantity).toFixed(2)}
                      </td>
                      <td className="py-4 px-6 text-right text-slate-600">
                        {movement.unit_price ? `₺${Number(movement.unit_price).toFixed(2)}` : '-'}
                      </td>
                      <td className="py-4 px-6 text-right text-slate-900 font-medium">
                        {movement.total_price ? `₺${Number(movement.total_price).toFixed(2)}` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {transactions.length === 0 ? (
            <div className="p-12 text-center text-slate-600">Henüz mali hareket bulunmuyor</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tarih</th>
                    <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tip</th>
                    <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Tutar</th>
                    <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Not</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => {
                    const typeInfo = getTransactionTypeDisplay(transaction.type);
                    const Icon = typeInfo.icon;
                    return (
                      <tr key={transaction.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                        <td className="py-4 px-6 text-slate-900">
                          {new Date(transaction.created_at).toLocaleDateString('tr-TR', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${typeInfo.color}`}
                          >
                            <Icon className="w-3 h-3" />
                            {typeInfo.label}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right text-slate-900 font-semibold">
                          ₺{Number(transaction.amount).toFixed(2)}
                        </td>
                        <td className="py-4 px-6 text-slate-600">{transaction.note || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
