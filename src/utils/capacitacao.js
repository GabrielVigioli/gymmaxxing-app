function buscarNumero(numero) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(numero * 10), 1000); // demora 1 segundo
  });
}

const numeros = [1, 2, 3];

const getNumbers = async () => {
  const resultados = await Promise.all(
    numeros.map((numero) => buscarNumero(numero)),
  );

  console.log(resultados);   // <- console.log DENTRO da função, igual antes
};

getNumbers();   // <- chama a função, FORA

