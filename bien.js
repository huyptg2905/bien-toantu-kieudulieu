let i = 10
let f = 20.5
let b = true
let s = 'Hà Nội'

document.write('i = ' + i)
document.write('<br/>')
document.write('f = ' + f)
document.write('<br/>')
document.write('b = ' + b)
document.write('<br/>')
document.write('s = ' + s)
document.write('<br/>')

let width = 20
let height = 10
let area = width * height
document.write('Area = ' + area)
document.write('<br/>')


let a = Number(prompt("Nhập số a:"));
let c = Number(prompt("Nhập số b:"));

if (c === 0) {
    alert("Không thể chia cho 0!");
}
else if (a % c === 0) {
    alert(a + " là bội số của " + c);
}
else {
    alert(a + " không phải là bội số của " + c);
}
