export default function StatCard({
    label,value
}){
    return(
        <article>
            <strong>{value}</strong>
            <p>{label}</p>
        </article>
    );
}
//FONKSİYON parametresindeki süslü parantezler props nesensinden lable ve value değerlerini alır.
//return içindeki süslü parantezlerin işi farklıdır javascript değerini jsx içine yerleştirir.
//value sözcüğünü parantezsiz yazarsak ekranda sayı yerine value metni görünür.
//articel kartın kapsıyacısı strong sayının p ise açıklamanın bulunduğu html tag ıdır.
//bir önceki kartınıza özel class adları varsa bu tanıma taşıyın.
//