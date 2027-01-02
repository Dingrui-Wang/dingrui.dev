def hold(b,d,w):
 u=max(-1,min(1,.1*w-26*b-50*d))
 return u,max(-.25,min(.25,5*d-.01*w)),1.19-.24*u,.27+.24*u
def fly(S,t,dt,h,w,x,v,a,u,r,p,m,B,X,Y,b,i,j,D,R,P,L=0):
 k=max;c=lambda x,l=1:x/k(1,abs(x)/l);s=range(len(P))
 y=h/(h+52);z=(9-3*S)*y+1.3*S
 q=k(0,h-500)*(1-S)
 V=(.9+2*k(h,0)*z+35*q)**.5
 A=k(5,9.8+(27 if q else z*(2-y)-S)-2.5*(w+V))
 l=k(2.9,(1.3,1)[S]*h/(V+2)+S)
 n=1+(h>.08)+(h>450)if S else 2+(h>14)+4*(q>0)+6*(h>1600)
 W=(a-v)*S*1e-4*(.7*abs(a)+22*(h>53)+21*(2.5<h<11))
 q=n==2
 e=c(W-(7.4*(x-(.29+.18j)*q-.27j*S+7.9*B)/l+5*(v+9.6*D+2.6*B))/l/A,.45)
 H=(2,3.3)[S]
 if h<H:e+=c(1+.1*S-h/H)*(.3*W-e)
 J=m*A/2450
 if b<.6:e=-.26;J=2.1
 if(h>1500)>S:e=1.4*a/u;J=min(11.6-1.7e-5*r*w*w,J)
 T=[min(1,.05+.95*J/n)*(o in(0,1,2,3,8,5,10)[:n]or n>7)for o in s]
 M=4.9*(c((1+.6*S)*(i+j*1j+e))-D)
 Q=(2*S-3)*M/k(.2,sum(P))-(.014+.021j)*q
 G=[c(Q-.08j*c(8*(R+X.imag))*1j**(4*o/3),.21)for o in s]
 a=c(M.real,.1)*(h>100)
 return T,G,([0,-a,a],[1.2-a]*2+[.28+a]*2)[S],c(.5j*M,.7),-c(10*R),(n,-1)
