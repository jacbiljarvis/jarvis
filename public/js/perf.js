/* Marca "deslizando" (una sola vez por gesto) para que canvas y shader se pausen mientras el dedo se mueve. Sin tocar el DOM por cada evento. */
(function(){var t=0,on=false,h=document.documentElement;
function start(){var b=document.body;if(!on){on=true;h.classList.add('is-scrolling');if(b)b.classList.add('is-scrolling')}clearTimeout(t);t=setTimeout(stop,160)}
function stop(){on=false;h.classList.remove('is-scrolling');if(document.body)document.body.classList.remove('is-scrolling')}
['scroll','touchmove','wheel'].forEach(function(e){window.addEventListener(e,start,{passive:true,capture:true})});
})();
