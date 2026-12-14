{
  const calculator = document.getElementById('estimate')
  const amount = document.getElementById('amount')
  const rate = document.getElementById('rate')
  const packing = document.getElementById('packing')
  const freight = document.getElementById('freight')
  const [minus, plus] = calculator.querySelectorAll('[data-change]')
  const money = new Intl.NumberFormat(document.documentElement.lang, {
    style: 'currency', currency: 'USD'
  })
  const hundredths = field => Math.round((field.valueAsNumber || 0) * 100)
  const minimum = Number(amount.min)
  const maximum = Number(amount.max)
  amount.inputMode = minimum === 1 ? 'numeric' : 'decimal'

  function validate(field) {
    const valid = field.validity.valid
    field.setAttribute('aria-invalid', String(!valid))
    document.getElementById(field.id + '-error').hidden = valid
    return valid
  }

  function update() {
    const quantityOK = validate(amount)
    const priceOK = validate(rate)
    const packingOK = validate(packing)
    const freightOK = validate(freight)
    minus.disabled = quantityOK && amount.valueAsNumber <= minimum
    plus.disabled = quantityOK && amount.valueAsNumber >= maximum

    // Keep whole units separate so even the largest allowed values stay within safe integer precision.
    const quantity = hundredths(amount)
    const price = hundredths(rate)
    const subtotal = Math.floor(quantity / 100) * price + Math.round((quantity % 100) * price / 100)
    const total = subtotal + hundredths(packing) + hundredths(freight)
    const productOK = quantityOK && priceOK
    document.getElementById('subtotal').textContent = productOK ? money.format(subtotal / 100) : '—'
    document.getElementById('total').textContent = productOK && packingOK && freightOK ? money.format(total / 100) : '—'
  }

  for (const button of [minus, plus]) {
    button.onclick = () => {
      const next = (amount.valueAsNumber || 0) + Number(button.dataset.change)
      amount.value = Math.min(maximum, Math.max(minimum, Number(next.toFixed(2))))
      update()
    }
  }
  calculator.querySelector('.reset').onclick = () => {
    for (const field of calculator.querySelectorAll('input')) field.value = field.defaultValue
    update()
  }
  calculator.addEventListener('input', update)
  update()
  calculator.hidden = false
}
