function main() {

    const element = document.getElementById('logout');
    const response = new XMLHttpRequest();

    element.addEventListener('click', () => {

        element.innerHTML = "Logging out";
        response.open("POST", "/userinfo");
        response.send({});
        //window.location.assign('/');

    })

}

main();