// 불이 종이를 타고 번지는 시각 지도 (fast marching). 결마다 번지는 빠르기가 다르다
#include <stdlib.h>
#include <math.h>
typedef struct{float t;int i;}N; static N*h; static int n;
static void push(float t,int i){int k=n++;while(k){int p=(k-1)/2;if(h[p].t<=t)break;h[k]=h[p];k=p;}h[k].t=t;h[k].i=i;}
static N pop(){N r=h[0],l=h[--n];int k=0;for(;;){int c=2*k+1;if(c>=n)break;if(c+1<n&&h[c+1].t<h[c].t)c++;if(h[c].t>=l.t)break;h[k]=h[c];k=c;}h[k]=l;return r;}
void march(const float*S,float*T,int W,int H,int cx,int cy,float ax){ char*d=calloc(W*H,1);h=malloc(sizeof(N)*W*(long)H*4);n=0;for(long i=0;i<(long)W*H;i++)T[i]=1e9f;T[cy*W+cx]=0;push(0,cy*W+cx);
 while(n){N q=pop();int i=q.i;if(d[i])continue;d[i]=1;int x=i%W,y=i/W;for(int k=0;k<4;k++){int X=x+(k==0)-(k==1),Y=y+(k==2)-(k==3);if(X<0||Y<0||X>=W||Y>=H)continue;int j=Y*W+X;if(d[j])continue;
  float a=1e9f,b=1e9f;if(X>0&&d[j-1])a=T[j-1];if(X<W-1&&d[j+1]&&T[j+1]<a)a=T[j+1];if(Y>0&&d[j-W])b=T[j-W];if(Y<H-1&&d[j+W]&&T[j+W]<b)b=T[j+W];
  float f=1.f/S[j],px=1.f/(ax*ax)/(f*f)*1.f,py=1.f/(f*f),t; // ((t-a)/hx)^2+((t-b)/hy)^2=1/S^2, hx=1/ax
  px=ax*ax;py=1.f; if(a>1e8f)t=b+f;else if(b>1e8f)t=a+f/ax;else{float A=px+py,B=px*a+py*b,C=px*a*a+py*b*b-f*f,D=B*B-A*C;if(D<0||(t=(B+sqrtf(D))/A)<fmaxf(a,b))t=fminf(a+f/ax,b+f);}
  if(t<T[j]){T[j]=t;push(t,j);}}}free(d);free(h);}
