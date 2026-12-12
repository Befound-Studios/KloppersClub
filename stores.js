const branch = document.querySelector('#branch');
const map = document.querySelector('#stores iframe');
function showBranch() {
  const option = branch.selectedOptions[0];
  const { address, phone } = option.dataset;
  const name = option.textContent;
  document.querySelector('#store-name').textContent = name;
  document.querySelector('#address').textContent = address;
  const call = document.querySelector('#phone');
  call.textContent = phone;
  call.href = 'tel:+27' + phone.slice(1).replaceAll(' ', '');
  const query = encodeURIComponent(name + ', ' + address + ', South Africa');
  document.querySelector('#maps').href = 'https://www.google.com/maps/search/?api=1&query=' + query;
  map.title = 'Google Maps – ' + name;
  map.src = 'https://www.google.com/maps?q=' + query + '&output=embed';
}
branch.addEventListener('change', showBranch);
branch.disabled = false;
showBranch();
