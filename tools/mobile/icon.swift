import AppKit

// E2 phosphor on a die-cut dark ground. 32 x 32 grid, no transparency.
let edge = Int(CommandLine.arguments[1])!
let cell = CGFloat(edge) / 32
let c = CGContext(data:nil,width:edge,height:edge,bitsPerComponent:8,bytesPerRow:0,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.noneSkipLast.rawValue)!
c.setShouldAntialias(false)
c.scaleBy(x:cell,y:cell)
func paint(_ rgb: Int) {c.setFillColor(red:CGFloat(rgb>>16)/255,green:CGFloat((rgb>>8)&255)/255,blue:CGFloat(rgb&255)/255,alpha:1)}
paint(0x0c1717);c.fill(CGRect(x:0,y:0,width:32,height:32))
func rect(_ x:Int,_ y:Int,_ w:Int,_ h:Int){c.fill(CGRect(x:x,y:y,width:w,height:h))}
for row in 0..<12 {
    let n=(row+1)/2
    paint(0x335848);rect(5,6+row-n,11,1)
    paint(0x87ae68);rect(16,6+row-n,11,1)
}
for x in 5...26 {
    let n=min(x-5,26-x)/2
    paint(0x537957);rect(x,9-n,1,12)
    paint(0x92b873);if x>=16{rect(x,9-n,1,12)}
    paint(0xe4e8b4);rect(x,21-n,1,2*n+1)
}
paint(0x11261e)
for column in [7,12,18,23] {
  let n=min(column-5,24-column)/2
  rect(column,17-n,2,2);rect(column,10-n,2,2)
  if column<16 {rect(column,14-n,2,2)}
}
paint(0x962f1c);rect(14,20,4,3)
let bitmap=NSBitmapImageRep(cgImage:c.makeImage()!)
try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:CommandLine.arguments[2]))
