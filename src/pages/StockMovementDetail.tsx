import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, TrendingUp, TrendingDown, Calendar, User, Package, DollarSign, Building2 } from 'lucide-react';

interface StockMovementInfo {
  id: string;
  product_id: string;
  products: { name: string; unit: string };
  client_id: string | null;
  clients: { first_name: string | null; last_name: string | null; company: string | null } | null;
  movement_type: string;
  quantity: number;
  unit_price: number | null;
  total_price: number | null;
  supplier: string | null;
  entry_date: string;
  created_at: string;
}

interface StockMovementDetailProps {
  movementId: string;
  onBack: () => void;
}

export default function StockMovementDetail({ movementId, onBack }: StockMovementDetailProps) {
  const [movement, setMovement] = useState<StockMovementInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMovementData();
  }, [movementId]);

  const loadMovementData = async () => {
    try {
      const { data, error } = await supabase
        .from('stock_movements')
        .select('*, products(name, unit), clients(first_name, last_name, company)')
        .eq('id', movementId)
        .single();

      if (error) throw error;
      setMovement(data);
    } catch (error) {
      console.error('Error loading movement:', error);
    } finally {
      setLoading(false);
    }
  };

  const getClientDisplay = () => {
    if (!movement?.clients) return '-';
    const { first_name, last_name, company } = movement.clients;
    if (company) return company;
    return `${first_name || ''} ${last_name || ''}`.trim() || 'İsimsiz';
  };

  const getMovementTypeInfo = () => {
    if (!movement) return { label: '', color: '', bgColor: '', icon: TrendingUp };

    if (movement.movement_type === 'giriş') {
      return {
        label: 'Giriş',
        color: 'text-green-700',
        bgColor: 'bg-green-100',
        icon: TrendingUp
      };
    } else {
      return {
        label: 'Çıkış',
        color: 'text-red-700',
        bgColor: 'bg-red-100',
        icon: TrendingDown
      };
    }
  };

  if (loading) {
    return <div className="text-center py-8">Yükleniyor...</div>;
  }

  if (!movement) {
    return <div className="text-center py-8">Hareket bulunamadı</div>;
  }

  const typeInfo = getMovementTypeInfo();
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
                <h2 className="text-2xl font-bold text-slate-900">Stok {typeInfo.label}</h2>
                <p className="text-slate-600 mt-1">{movement.products.name}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-600">Miktar</p>
              <p className={`text-4xl font-bold ${typeInfo.color}`}>
                {Number(movement.quantity).toFixed(2)}
              </p>
              <p className="text-sm text-slate-600 mt-1">{movement.products.unit}</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <div className="bg-slate-100 p-3 rounded-lg">
                <Package className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Ürün</p>
                <p className="text-slate-900 font-medium">{movement.products.name}</p>
                <p className="text-sm text-slate-500">{movement.products.unit}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="bg-slate-100 p-3 rounded-lg">
                <Calendar className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Tarih</p>
                <p className="text-slate-900 font-medium">
                  {new Date(movement.entry_date).toLocaleDateString('tr-TR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className={`${typeInfo.bgColor} p-3 rounded-lg`}>
                <TypeIcon className={`w-5 h-5 ${typeInfo.color}`} />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Hareket Tipi</p>
                <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${typeInfo.bgColor} ${typeInfo.color}`}>
                  <TypeIcon className="w-4 h-4" />
                  {typeInfo.label}
                </span>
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
            <div className="flex items-start gap-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Miktar</p>
                <p className="text-2xl font-bold text-slate-900">
                  {Number(movement.quantity).toFixed(2)}
                </p>
                <p className="text-sm text-slate-500">{movement.products.unit}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="bg-slate-100 p-3 rounded-lg">
                <DollarSign className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Birim Fiyat</p>
                <p className="text-2xl font-bold text-slate-900">
                  {movement.unit_price ? `₺${Number(movement.unit_price).toFixed(2)}` : '-'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="bg-slate-100 p-3 rounded-lg">
                <DollarSign className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Toplam Tutar</p>
                <p className="text-2xl font-bold text-slate-900">
                  {movement.total_price ? `₺${Number(movement.total_price).toFixed(2)}` : '-'}
                </p>
              </div>
            </div>
          </div>

          {movement.supplier && (
            <div className="flex items-start gap-3 pt-6 border-t border-slate-200">
              <div className="bg-slate-100 p-3 rounded-lg">
                <Building2 className="w-5 h-5 text-slate-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-slate-600 mb-2">Tedarikçi</p>
                <p className="text-slate-900 bg-slate-50 p-4 rounded-lg border border-slate-200 font-medium">
                  {movement.supplier}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
