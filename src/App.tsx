export default function App() {
  const invoiceUrl = `${import.meta.env.BASE_URL}materials/invoice-demo.pdf`
  return (
    <main>
      <h1>Заявка № 853933</h1>
      <a href={invoiceUrl} download="invoice-DEMO-853933.pdf">
        Скачать счёт
      </a>
    </main>
  )
}
