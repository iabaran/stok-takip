import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, TrendingUp, TrendingDown, Package } from 'lucide-react';

interface ProductInfo {
  id: string;
  name: string;
  unit: string;
}

interface StockMovement {
  id: string;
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

interface ProductStats {
  total_in: number;
  total_out: number;
  current_stock: number;
}

interface ProductDetailProps {
  productId: string;
  onBack: () => void;
}

export default function ProductDetail({ productId, onBack }: ProductDetailProps) {
  const [product, setProduct] = useState<ProductInfo | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [stats, setStats] = useState<ProductStats>({ total_in: 0, total_out: 0, current_stock: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProductData();
  }, [productId]);

  const loadProductData = async () => {
    try {
      const [productRes, movementsRes] = await Promise.all([
        supabase.from('products').select('*').eq('id', productId).single(),
        supabase
          .from('stock_movements')
          .select('*, clients(first_name, last_name, company)')
          .eq('product_id', productId)
          .order('entry_date', { ascending: false }),
      ]);

      if (productRes.error) throw productRes.error;
      if (movementsRes.error) throw movementsRes.error;

      setProduct(productRes.data);
      setMovements(movementsRes.data || []);

      const totalIn = movementsRes.data
        ?.filter((m) => m.movement_type === 'giriş')
        .reduce((sum, m) => sum + Number(m.quantity), 0) || 0;

      const totalOut = movementsRes.data
        ?.filter((m) => m.movement_type === 'çıkış')
        .reduce((sum, m) => sum + Number(m.quantity), 0) || 0;

      setStats({
        total_in: totalIn,
        total_out: totalOut,
        current_stock: totalIn - totalOut,
      });
    } catch (error) {
      console.error('Error loading product data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getClientDisplay = (movement: StockMovement) => {
    if (!movement.clients) return '-';
    const { first_name, last_name, company } = movement.clients;
    if (company) return company;
    return `${first_name || ''} ${last_name || ''}`.trim() || 'İsimsiz';
  };

  if (loading) {
    return <div className="text-center py-8">Yükleniyor...</div>;
  }

  if (!product) {
    return <div className="text-center py-8">Ürün bulunamadı</div>;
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
            <h2 className="text-2xl font-bold text-slate-900">{product.name}</h2>
            <p className="text-slate-600 mt-1">Birim: {product.unit}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3">
            <div className="bg-green-100 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Toplam Giriş</p>
              <p className="text-2xl font-bold text-slate-900">{stats.total_in.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3">
            <div className="bg-red-100 p-3 rounded-lg">
              <TrendingDown className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Toplam Çıkış</p>
              <p className="text-2xl font-bold text-slate-900">{stats.total_out.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-3 rounded-lg">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Mevcut Stok</p>
              <p className="text-2xl font-bold text-slate-900">{stats.current_stock.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900">Stok Hareketleri ({movements.length})</h3>
        </div>
        {movements.length === 0 ? (
          <div className="p-12 text-center text-slate-600">Henüz hareket bulunmuyor</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tarih</th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Müşteri</th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tip</th>
                  <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Miktar</th>
                  <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Birim Fiyat</th>
                  <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Toplam</th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tedarikçi</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                    <td className="py-4 px-6 text-slate-900">
                      {new Date(movement.entry_date).toLocaleDateString('tr-TR')}
                    </td>
                    <td className="py-4 px-6 text-slate-600">{getClientDisplay(movement)}</td>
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
                    <td className="py-4 px-6 text-slate-600">{movement.supplier || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
