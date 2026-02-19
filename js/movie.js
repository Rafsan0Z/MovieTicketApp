
let startX, startY, endX, endY;
let original;

function handleTouchBegin(event) {

    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;

}

function handleTouchEnd(event) {

    endX = event.changedTouches[0].clientX;
    endY = event.changedTouches[0].clientY;

    let changeX = Math.abs(endX - startX);
    let changeY = Math.abs(endY - startY);

    let element = document.getElementById("swipeSection");

    if (changeX > changeY && changeX > 50) {

        if (endX - startX > 0) {

            console.log('swiped right');
            element.innerHTML = original;


        }
        else {

            console.log("went the other way");
            element.innerHTML = `

                <form action="/" method="POST">
                  <h3>Deleting Movies</h3>
                    <input type="hidden" name="for" value="delete" />
                    <div>
                        <label for="name">Movie Title:</label>
                        <input type="text" id="name" placeholder="Name" value="" name="name" required />
                        <l>&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;And back again, Swipe Left!</l>
                    </div>
                    <div>
                        <label for="duration">Duration:</label>
                        <input type="number" min="0" id="duration" placeholder="0" value="" name="duration" required />
                    </div>

                    <div>
                        <button type="submit">Delete</button>
                    </div>
                </form>


            `;


        }

    }

}

function main() {

    const getsmth = document.querySelectorAll('[id=TicketButton]');
    const response = new XMLHttpRequest();

    const swipeElement = document.getElementById("swipeSection");

    if (swipeElement) {
        original = swipeElement.innerHTML;
        swipeElement.addEventListener('touchstart', handleTouchBegin, false);
        swipeElement.addEventListener('touchend', handleTouchEnd, false);

    }

    getsmth.forEach( (each) => {

        each.addEventListener('click', () => {

            let name = '';
            let filename = '';
            let duration = 0;
            const childs = each.parentNode.children;
            for (let i = 0; i < childs.length; i++) {

                const file = childs[i].getAttribute('src');
                const test = childs[i].getAttribute('value');
                const pick = childs[i].getAttribute('id');
                if (file) filename = file;
                if (test && pick == 'name') name = test;
                if (test && pick == 'duration') duration = +test;
                

            }
            /*response.open("GET", "/movies");
            response.send();*/
            response.open("POST", "/tickets");
            response.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
            const body = JSON.stringify({

                name: name,
                duration: duration,
                filename: filename,
                seats : []


            });
            response.send(body);
            window.location.assign("/tickets");
            //console.log(query);

        });

    });

}

main();